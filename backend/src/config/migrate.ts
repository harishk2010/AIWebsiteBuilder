import { Pool } from 'pg';
import { config } from './env';

async function ensureDatabase() {
  const adminUrl = config.databaseUrl.replace(/\/[^/]+(\?.*)?$/, '/postgres');
  const adminPool = new Pool({ connectionString: adminUrl, ssl: config.nodeEnv === 'production' ? { rejectUnauthorized: false } : false });
  const client = await adminPool.connect();
  try {
    const dbName = config.databaseUrl.split('/').pop()?.split('?')[0] || 'aibuilderdb';
    const res = await client.query(`SELECT 1 FROM pg_database WHERE datname = $1`, [dbName]);
    if ((res.rowCount ?? 0) === 0) {
      await client.query(`CREATE DATABASE "${dbName}"`);
      console.log(`✅ Created database "${dbName}"`);
    } else {
      console.log(`✅ Database "${dbName}" already exists`);
    }
  } finally { client.release(); await adminPool.end(); }
}

async function migrate() {
  await ensureDatabase();
  const { pool } = await import('./db');
  const client = await pool.connect();
  try {
    await client.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);

    // Users table — now includes vercel_token column
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        name          VARCHAR(120) NOT NULL,
        email         VARCHAR(255) UNIQUE NOT NULL,
        password      VARCHAR(255) NOT NULL,
        vercel_token  TEXT,
        created_at    TIMESTAMPTZ DEFAULT NOW(),
        updated_at    TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Add vercel_token to existing users table if column doesn't exist
    await client.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS vercel_token TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS projects (
        id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name        VARCHAR(255) NOT NULL,
        prompt      TEXT NOT NULL,
        status      VARCHAR(30) DEFAULT 'pending',
        plan        JSONB,
        files       JSONB,
        deploy_url  TEXT,
        vercel_id   TEXT,
        error       TEXT,
        created_at  TIMESTAMPTZ DEFAULT NOW(),
        updated_at  TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
    `);

    console.log('✅ Migrations complete.');
  } catch (err) { console.error('Migration error:', err); throw err; }
  finally { client.release(); await pool.end(); }
}

migrate().catch(e => { console.error(e); process.exit(1); });
