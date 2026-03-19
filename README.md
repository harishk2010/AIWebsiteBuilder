# ⚡ AI Builder — Full Stack App

> Describe your app in one sentence. AI agents plan, code, and deploy it to Vercel automatically.

---

## What This Is

A full-stack web app where users type a prompt like *"A todo app with categories and dark mode"* and four AI agents:

1. **Planner** — turns the prompt into a structured app plan (pages, components, features)
2. **Architect** — decides exactly which files to generate
3. **Coder** — writes every `.tsx`, `.ts`, `.css`, and config file
4. **Deployer** — uploads all files to Vercel and returns a live URL

The frontend shows real-time build progress with a file explorer to view every generated file.

---

## Tech Stack

| Layer     | Technology |
|-----------|-----------|
| Frontend  | Next.js 14 (App Router), TypeScript, Tailwind CSS |
| Backend   | Node.js, Express, TypeScript |
| Database  | PostgreSQL |
| LLM       | Groq (default) / Ollama / Gemini / OpenAI-compatible |
| Deploy target | Vercel API |

---

## Project Structure

```
ai-agent-app/
├── backend/
│   ├── src/
│   │   ├── agents/
│   │   │   ├── plannerAgent.ts     # Stage 1: prompt → structured plan
│   │   │   ├── architectAgent.ts   # Stage 2: plan → file list
│   │   │   ├── coderAgent.ts       # Stage 3: file list → actual code
│   │   │   ├── deployerAgent.ts    # Stage 4: files → Vercel live URL
│   │   │   └── pipeline.ts         # Orchestrator + 12-step post-processor
│   │   ├── config/
│   │   │   ├── db.ts               # PostgreSQL pool
│   │   │   ├── env.ts              # All environment variables
│   │   │   └── migrate.ts          # Database table creation
│   │   ├── middleware/
│   │   │   ├── auth.ts             # JWT verification middleware
│   │   │   └── errorHandler.ts     # Global error handler
│   │   ├── models/
│   │   │   ├── User.ts             # User CRUD
│   │   │   └── Project.ts          # Project/build CRUD
│   │   ├── routes/
│   │   │   ├── auth.ts             # POST /auth/register, /auth/login, GET /auth/me
│   │   │   ├── build.ts            # POST /build, GET /build/:id/status, etc.
│   │   │   └── chat.ts             # POST /chat/message
│   │   ├── services/
│   │   │   └── llmService.ts       # Provider-agnostic LLM (Groq/Ollama/Gemini/OpenAI)
│   │   └── server.ts               # Express app entry point
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
└── frontend/
    ├── app/
    │   ├── (auth)/
    │   │   ├── login/page.tsx       # Login form
    │   │   └── signup/page.tsx      # Registration form
    │   ├── build/[id]/page.tsx      # Live build progress + file viewer
    │   ├── dashboard/page.tsx       # Project list + prompt box
    │   ├── page.tsx                 # Landing page
    │   ├── layout.tsx               # Root layout
    │   └── globals.css              # Tailwind + custom classes
    ├── lib/
    │   ├── api.ts                   # Axios instance with JWT interceptor
    │   └── types.ts                 # Shared TypeScript types
    ├── .env.example
    ├── package.json
    ├── tailwind.config.js
    └── next.config.js
```

---

## Prerequisites

Make sure you have these installed before starting:

- **Node.js 18+** — [nodejs.org](https://nodejs.org)
- **PostgreSQL 14+** — [postgresql.org](https://www.postgresql.org/download/)
- **A Groq API key** (free) — [console.groq.com](https://console.groq.com) ← takes 30 seconds

Optional:
- **Vercel token** (for actual deployment) — [vercel.com/account/tokens](https://vercel.com/account/tokens)
- **Ollama** (for free local LLM) — [ollama.com](https://ollama.com)

---

## Step-by-Step Setup

### Step 1 — Clone and enter the project

```bash
# If you unzipped the file:
cd ai-agent-app

# You should see two folders:
ls
# backend/   frontend/
```

---

### Step 2 — Set up PostgreSQL

**On macOS (Homebrew):**
```bash
brew install postgresql@16
brew services start postgresql@16
createdb aibuilderdb
```

**On Ubuntu/Debian:**
```bash
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo -u postgres createdb aibuilderdb
```

**On Windows:**
Download and install from [postgresql.org](https://www.postgresql.org/download/windows/), then create the database in pgAdmin or run:
```cmd
createdb aibuilderdb
```

---

### Step 3 — Configure the backend

```bash
cd backend
cp .env.example .env
```

Open `.env` and fill in:

```env
# Required — get a free key at https://console.groq.com
GROQ_API_KEY=gsk_your_actual_key_here

# Required — change this to any long random string
JWT_SECRET=my-super-secret-jwt-key-change-this

# Required — your postgres connection (adjust user/password if needed)
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/aibuilderdb

# Optional — without this, deploy is skipped (mock mode)
VERCEL_TOKEN=your_vercel_token_here
```

**Everything else can stay as default.**

---

### Step 4 — Install backend dependencies and run migrations

```bash
# Still in the backend/ folder
npm install
npm run db:migrate
```

You should see:
```
✅ Database "aibuilderdb" already exists
Creating tables...
✅ Migrations complete.
```

---

### Step 5 — Start the backend

```bash
npm run dev
```

You should see:
```
✅ PostgreSQL connected
🚀 AI Builder Backend
   http://localhost:8000
   LLM: Groq / llama-3.3-70b-versatile
   Vercel: ✗ mock mode
```

**Leave this terminal running.**

---

### Step 6 — Configure the frontend

Open a new terminal:

```bash
cd frontend
cp .env.example .env
```

The default `.env` is fine for local development:
```env
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
```

---

### Step 7 — Install frontend dependencies

```bash
npm install
```

---

### Step 8 — Start the frontend

```bash
npm run dev
```

You should see:
```
▲ Next.js 14.2.29
- Local: http://localhost:3000
```

---

### Step 9 — Open the app

Visit **http://localhost:3000** in your browser.

1. Click **"Create account"** — sign up with any email/password
2. You'll land on the Dashboard
3. Type a prompt like: `A recipe app with search and categories`
4. Click **"Build app"**
5. You'll be redirected to the build progress page
6. Watch the pipeline run in real time (Planning → Architecting → Coding → Deploying)
7. Once done, click any file in the left panel to view its generated code
8. If you set a Vercel token, click **"View live app"** to open your deployed app

---

## LLM Provider Options

Edit `backend/.env` to switch providers — no code changes needed.

### Option A: Groq (default — free, fast cloud API)
```env
LLM_PROVIDER=groq
GROQ_API_KEY=gsk_your_key_here
GROQ_MODEL=llama-3.3-70b-versatile
```
Get a free key at [console.groq.com](https://console.groq.com). ~100 requests/day free.

---

### Option B: Ollama (free, local, unlimited — best for heavy use)
```env
LLM_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5-coder:7b
```

First install and run Ollama:
```bash
# Install: https://ollama.com

# Pull the model (one-time, ~4 GB download)
ollama pull qwen2.5-coder:7b    # 16 GB RAM
# or
ollama pull qwen2.5-coder:14b   # 32 GB RAM (better quality)

# Start the server
ollama serve
```
Then restart the backend.

---

### Option C: Google Gemini (250 req/day free)
```env
LLM_PROVIDER=gemini
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-2.0-flash
```
Get a free key at [ai.google.dev](https://ai.google.dev).

---

### Option D: OpenAI or OpenRouter
```env
LLM_PROVIDER=openai
OPENAI_BASE_URL=https://api.openai.com/v1   # or https://openrouter.ai/api/v1
OPENAI_API_KEY=sk-your-key-here
OPENAI_MODEL=gpt-4o-mini
```

---

## API Reference

All `/build` and `/chat` routes require the header:
```
Authorization: Bearer <your_jwt_token>
```

### Auth
| Method | Path | Body | Response |
|--------|------|------|----------|
| POST | `/auth/register` | `{name, email, password}` | `{access_token, user}` |
| POST | `/auth/login` | `{email, password}` | `{access_token, user}` |
| GET | `/auth/me` | — | `{id, name, email}` |

### Build
| Method | Path | Body | Response |
|--------|------|------|----------|
| POST | `/build` | `{prompt}` | `{projectId, status}` — responds immediately |
| GET | `/build/:id/status` | — | `{status, plan, files, deployUrl, error}` |
| GET | `/build` | — | Array of all your projects |
| DELETE | `/build/:id` | — | `{message}` |

### Build status values
```
pending → planning → architecting → coding → deploying → done
                                                        ↘ error
```

### Chat
| Method | Path | Body | Response |
|--------|------|------|----------|
| POST | `/chat/message` | `{message, history?}` | `{response}` |

---

## How the Build Pipeline Works

```
User prompt
    │
    ▼
┌─────────────┐
│  Planner    │  LLM turns "a todo app" into structured JSON:
│  Agent      │  { appName, pages, features, components, styling }
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  Architect  │  LLM returns which files to create:
│  Agent      │  [ {path: "app/page.tsx", purpose: "Home page"}, ... ]
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  Coder      │  LLM writes each file one at a time (with context
│  Agent      │  from already-generated files to keep interfaces consistent)
└──────┬──────┘
       │
       ▼
┌─────────────────────────────┐
│  Post-Processor (12 steps)  │  Deterministic fixes:
│                             │  1. Strip markdown fences
│                             │  2. Strip file-heading comments  
│                             │  3. Remove all 'use client' variants
│                             │  4. Truncate multi-file dumps
│                             │  5. Force-correct all config files
│                             │  6. Fix Pages Router patterns
│                             │  7. Add missing default exports
│                             │  8. Fix broken import paths
│                             │  8.5 Re-add missing component imports
│                             │  9. Strip banned package imports
│                             │  10. Auto-add 'use client' where needed
│                             │  11. Wrap useSearchParams in Suspense
│                             │  12. Final fence sweep
└──────┬──────────────────────┘
       │
       ▼
┌─────────────┐
│  Deployer   │  Uploads all files to Vercel API as base64,
│  Agent      │  polls every 5s until READY, returns live URL
└─────────────┘
```

---

## Troubleshooting

**"PostgreSQL not ready" on startup**
```bash
# Check postgres is running
pg_isready
# Run migrations
cd backend && npm run db:migrate
```

**"GROQ_API_KEY not set" error**
```bash
# Make sure you copied the env file
cp .env.example .env
# Then edit .env and add your actual key
```

**Build stuck on "coding" for >5 minutes**

The Groq free tier has rate limits. Either:
- Wait and try again (limits reset hourly)
- Switch to Ollama (`LLM_PROVIDER=ollama`) for unlimited local requests

**Frontend shows blank page**
```bash
# Check the backend is running
curl http://localhost:8000/health
# Should return: {"status":"healthy","db":"connected"}
```

**"Route not found" errors**
Make sure both servers are running:
- Backend: `cd backend && npm run dev` → port 8000
- Frontend: `cd frontend && npm run dev` → port 3000

**Generated app has build errors on Vercel**

This is normal for complex prompts — the LLM occasionally makes mistakes. Tips:
- Keep prompts specific (mention the pages and features explicitly)
- Try regenerating (delete the project and build again)
- Switch to a better model (`qwen2.5-coder:14b` via Ollama if you have 32GB RAM)

---

## Deploying This App to Production

### Backend (Railway — recommended, free tier)
1. Go to [railway.app](https://railway.app) and create a new project
2. Add a PostgreSQL database service
3. Deploy from GitHub or upload the backend folder
4. Set all env vars from `.env.example` in the Railway dashboard
5. Railway auto-detects `npm run start` as the start command

### Frontend (Vercel)
1. Go to [vercel.com](https://vercel.com) and import your frontend folder
2. Set `NEXT_PUBLIC_BACKEND_URL` to your Railway backend URL
3. Deploy — Vercel auto-detects Next.js

---

## Changes Made in This Version (v2)

### Backend
- **`llmService.ts`** — replaced LangChain + Groq-only with a universal provider switcher. Supports Groq, Ollama, Gemini, and any OpenAI-compatible API using raw `fetch()`. Zero extra dependencies.
- **`coderAgent.ts`** — the original had a placeholder `SYSTEM` prompt (`"... keep your full SYSTEM prompt as is"`). Replaced with real strict rules that ban `<Head>`, `pages/` directory, and all external packages.
- **`architectAgent.ts`** — fixed markdown fence stripping regex, fixed `.replace()` to use regex so it catches all occurrences not just the first.
- **`pipeline.ts`** — fixed Step 3 + Step 10 race condition (Step 3 now strips all directives, Step 10 adds them cleanly without a double-add risk). Fixed `../` import resolver with a proper stack-based path algorithm.
- **`routes/chat.ts`** — removed import of `OrchestratorAgent` which didn't exist (would crash the server).
- **`routes/auth.ts`** — fixed `jwt.sign` typing, added `GET /auth/me` endpoint.
- **`server.ts`** — mounted the `/chat` route (it was imported but never used), added LLM label on startup.
- **`migrate.ts`** — clean rewrite with proper error exit code.
- **`package.json`** — removed `axios`, `@langchain/groq`, `@langchain/core`, `langchain`. Added nothing — uses only Node built-ins + existing deps.

### Frontend
- **`layout.tsx`** — removed `react-hot-toast` `<Toaster>` (server components can't render client components without a boundary — caused hydration errors).
- **`app/page.tsx`** — replaced all `lucide-react` imports with emoji/unicode. `lucide-react` was not in the final dep list.
- **`login/page.tsx`** — removed `lucide-react`, `js-cookie`, `react-hot-toast`. Uses native cookie API and inline error state.
- **`signup/page.tsx`** — same fixes as login.
- **`dashboard/page.tsx`** — removed `lucide-react`, `js-cookie`, `react-hot-toast`, `clsx`. Built-in notice system replaces toast. Auto-refresh only triggers when active builds exist.
- **`build/[id]/page.tsx`** — complete rewrite. Removed all external deps. Added language label, copy button with state feedback, emoji stage indicators, proper `useCallback` on poll to avoid stale closure.
- **`lib/api.ts`** — removed `js-cookie`, uses native `document.cookie` API.
- **`package.json`** — removed `lucide-react`, `react-hot-toast`, `js-cookie`, `@types/js-cookie`, `clsx`. Down to just `next`, `react`, `react-dom`, `axios`.
