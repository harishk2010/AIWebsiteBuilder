import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port:        parseInt(process.env.PORT || '8000', 10),
  nodeEnv:     process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  jwtSecret:    process.env.JWT_SECRET || 'change-this-secret-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  databaseUrl: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/aibuilderdb',
  llmProvider: (process.env.LLM_PROVIDER || 'groq') as 'groq' | 'ollama' | 'openai' | 'gemini',
  groqApiKey: process.env.GROQ_API_KEY || '',
  groqModel:  process.env.GROQ_MODEL   || 'llama-3.3-70b-versatile',
  ollamaBaseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
  ollamaModel:   process.env.OLLAMA_MODEL    || 'qwen2.5-coder:7b',
  openaiBaseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
  openaiApiKey:  process.env.OPENAI_API_KEY  || '',
  openaiModel:   process.env.OPENAI_MODEL    || 'gpt-4o-mini',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel:  process.env.GEMINI_MODEL   || 'gemini-2.0-flash',
  vercelToken: process.env.VERCEL_TOKEN || '',
};
export const isDev     = config.nodeEnv === 'development';
export const hasVercel = config.vercelToken.length > 0;
