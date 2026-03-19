import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config, isDev } from './config/env';
import { pool } from './config/db';
import { pingLLM, getModelLabel } from './services/llmService';
import { errorHandler } from './middleware/errorHandler';
import authRoutes    from './routes/auth';
import buildRoutes   from './routes/build';
import chatRoutes    from './routes/chat';
import profileRoutes from './routes/profile';

const app = express();
app.use(helmet());
app.use(morgan(isDev ? 'dev' : 'combined'));
app.use(cors({
  origin: [config.frontendUrl, 'http://localhost:3000', 'http://localhost:5173'],
  credentials: true,
  methods: ['GET','POST','PUT','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
}));
app.use(express.json({ limit: '4mb' }));

app.use('/auth',    authRoutes);
app.use('/build',   buildRoutes);
app.use('/chat',    chatRoutes);
app.use('/profile', profileRoutes);

app.get('/', (_req, res) => res.json({ status: 'ok', app: 'AI Builder', llm: getModelLabel() }));
app.get('/health', async (_req, res) => {
  try { await pool.query('SELECT 1'); res.json({ status: 'healthy', db: 'connected', llm: getModelLabel() }); }
  catch { res.status(503).json({ status: 'unhealthy', db: 'disconnected' }); }
});
app.use((_req, res) => res.status(404).json({ detail: 'Route not found' }));
app.use(errorHandler);

async function start() {
  try { await pool.query('SELECT 1'); console.log('✅ PostgreSQL connected'); }
  catch { console.warn('⚠️  PostgreSQL not ready — run: npm run db:migrate'); }
  try { await pingLLM(); }
  catch (err: any) {
    console.error('❌ LLM not reachable:', err.message);
    if (config.llmProvider === 'groq')   console.error('   Fix: check GROQ_API_KEY in .env');
    if (config.llmProvider === 'ollama') console.error(`   Fix: run "ollama serve" and "ollama pull ${config.ollamaModel}"`);
    if (config.llmProvider === 'gemini') console.error('   Fix: check GEMINI_API_KEY in .env');
    if (config.llmProvider === 'openai') console.error('   Fix: check OPENAI_API_KEY and OPENAI_BASE_URL in .env');
  }
  app.listen(config.port, () => {
    console.log(`\n🚀 AI Builder Backend`);
    console.log(`   http://localhost:${config.port}`);
    console.log(`   LLM:    ${getModelLabel()}`);
    console.log(`   Vercel: ${config.vercelToken ? '✓ server token set' : '⚠ not set (users need own token)'}\n`);
  });
}
start();
