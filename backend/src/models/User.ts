import { query, queryOne } from '../config/db';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  vercel_token: string | null;
  created_at: string;
  updated_at: string;
}

export const UserModel = {
  findByEmail: (email: string) =>
    queryOne<User>('SELECT * FROM users WHERE email = $1', [email]),

  findById: (id: string) =>
    queryOne<User>(
      'SELECT id, name, email, vercel_token, created_at, updated_at FROM users WHERE id = $1',
      [id]
    ),

  async create(name: string, email: string, hashedPassword: string): Promise<User> {
    const rows = await query<User>(
      'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id, name, email, vercel_token, created_at, updated_at',
      [name, email, hashedPassword]
    );
    return rows[0];
  },

  // Update profile — name and/or email
  async updateProfile(id: string, name: string, email: string): Promise<User> {
    const rows = await query<User>(
      `UPDATE users SET name = $1, email = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING id, name, email, vercel_token, created_at, updated_at`,
      [name, email, id]
    );
    return rows[0];
  },

  // Save user's personal Vercel token
  async updateVercelToken(id: string, token: string | null): Promise<void> {
    await query(
      'UPDATE users SET vercel_token = $1, updated_at = NOW() WHERE id = $2',
      [token, id]
    );
  },

  // Change password
  async updatePassword(id: string, hashedPassword: string): Promise<void> {
    await query(
      'UPDATE users SET password = $1, updated_at = NOW() WHERE id = $2',
      [hashedPassword, id]
    );
  },

  // Get vercel token for pipeline use
  getVercelToken: (id: string) =>
    queryOne<{ vercel_token: string | null }>(
      'SELECT vercel_token FROM users WHERE id = $1',
      [id]
    ),
};
