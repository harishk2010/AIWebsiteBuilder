import { config } from '../config/env';
import * as https from 'https';
import * as http  from 'http';

// ─────────────────────────────────────────────────────────────────────────────
// Provider-agnostic LLM service
//
// Uses Node's built-in http/https modules instead of fetch() so it works
// reliably on Node 18+ regardless of network/proxy/SSL configuration.
// Switch provider by setting LLM_PROVIDER in .env:
//   groq | ollama | openai | gemini
// ─────────────────────────────────────────────────────────────────────────────

export type Msg = { role: 'system' | 'user' | 'assistant'; content: string };

// ── core HTTP helper using Node built-ins (no fetch, no axios) ────────────────
function httpRequest(url: string, body: object, headers: Record<string, string>): Promise<string> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const isHttps = parsed.protocol === 'https:';
    const lib = isHttps ? https : http;

    const payload = JSON.stringify(body);
    const reqHeaders = {
      'Content-Type':   'application/json',
      'Content-Length': Buffer.byteLength(payload).toString(),
      ...headers,
    };

    const req = lib.request(
      {
        hostname: parsed.hostname,
        port:     parsed.port || (isHttps ? 443 : 80),
        path:     parsed.pathname + parsed.search,
        method:   'POST',
        headers:  reqHeaders,
        timeout:  120_000, // 2 min — LLM can be slow
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf-8');
          if ((res.statusCode ?? 0) >= 400) {
            reject(new Error(`HTTP ${res.statusCode}: ${text.slice(0, 400)}`));
          } else {
            resolve(text);
          }
        });
      },
    );

    req.on('error', (err) => reject(new Error(`Request failed: ${err.message}`)));
    req.on('timeout', () => { req.destroy(); reject(new Error('LLM request timed out after 2 minutes')); });
    req.write(payload);
    req.end();
  });
}

// ── Groq ──────────────────────────────────────────────────────────────────────
async function callGroq(messages: Msg[], temperature: number): Promise<string> {
  if (!config.groqApiKey) {
    throw new Error('GROQ_API_KEY not set in .env — get a free key at https://console.groq.com');
  }
  const text = await httpRequest(
    'https://api.groq.com/openai/v1/chat/completions',
    { model: config.groqModel, messages, temperature, max_tokens: 8000 },
    { Authorization: `Bearer ${config.groqApiKey}` },
  );
  const d = JSON.parse(text);
  if (!d.choices?.[0]?.message?.content) throw new Error(`Groq bad response: ${text.slice(0, 200)}`);
  return d.choices[0].message.content as string;
}

// ── Ollama ────────────────────────────────────────────────────────────────────
async function callOllama(messages: Msg[], temperature: number): Promise<string> {
  const text = await httpRequest(
    `${config.ollamaBaseUrl}/api/chat`,
    { model: config.ollamaModel, messages, stream: false, options: { temperature, num_ctx: 32768 } },
    {},
  );
  const d = JSON.parse(text);
  if (!d.message?.content) throw new Error(`Ollama bad response: ${text.slice(0, 200)}`);
  return d.message.content as string;
}

// ── OpenAI-compatible ─────────────────────────────────────────────────────────
async function callOpenAI(messages: Msg[], temperature: number): Promise<string> {
  if (!config.openaiApiKey) throw new Error('OPENAI_API_KEY not set in .env');
  const text = await httpRequest(
    `${config.openaiBaseUrl}/chat/completions`,
    { model: config.openaiModel, messages, temperature, max_tokens: 8000 },
    { Authorization: `Bearer ${config.openaiApiKey}` },
  );
  const d = JSON.parse(text);
  if (!d.choices?.[0]?.message?.content) throw new Error(`OpenAI bad response: ${text.slice(0, 200)}`);
  return d.choices[0].message.content as string;
}

// ── Google Gemini ─────────────────────────────────────────────────────────────
async function callGemini(messages: Msg[], temperature: number): Promise<string> {
  if (!config.geminiApiKey) throw new Error('GEMINI_API_KEY not set in .env — get a free key at https://ai.google.dev');
  const system   = messages.find(m => m.role === 'system')?.content ?? '';
  const contents = messages
    .filter(m => m.role !== 'system')
    .map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] }));

  const text = await httpRequest(
    `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent?key=${config.geminiApiKey}`,
    {
      systemInstruction: system ? { parts: [{ text: system }] } : undefined,
      contents,
      generationConfig: { temperature, maxOutputTokens: 8000 },
    },
    {},
  );
  const d = JSON.parse(text);
  const content = d.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!content) throw new Error(`Gemini bad response: ${text.slice(0, 200)}`);
  return content as string;
}

// ── Public API ────────────────────────────────────────────────────────────────
export async function callLLM(messages: Msg[], temperature = 0.2): Promise<string> {
  switch (config.llmProvider) {
    case 'ollama': return callOllama(messages, temperature);
    case 'openai': return callOpenAI(messages, temperature);
    case 'gemini': return callGemini(messages, temperature);
    default:       return callGroq(messages, temperature);
  }
}

export function getModelLabel(): string {
  switch (config.llmProvider) {
    case 'ollama': return `Ollama / ${config.ollamaModel}`;
    case 'openai': return `OpenAI-compat / ${config.openaiModel}`;
    case 'gemini': return `Gemini / ${config.geminiModel}`;
    default:       return `Groq / ${config.groqModel}`;
  }
}

/** Startup health-check — verifies the LLM is reachable */
export async function pingLLM(): Promise<void> {
  const reply = await callLLM([{ role: 'user', content: 'Reply with the single word: ok' }], 0);
  console.log(`✅ LLM reachable (${getModelLabel()}) — replied: "${reply.trim().slice(0, 30)}"`);
}
