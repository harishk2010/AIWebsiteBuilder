import Link from 'next/link';

const stages = [
  { emoji: '🧠', label: 'Planner',    desc: 'Breaks your prompt into pages, features & components' },
  { emoji: '🏗️',  label: 'Architect', desc: 'Designs the full file structure for your Next.js app' },
  { emoji: '💻', label: 'Coder',      desc: 'Writes every file — TypeScript, Tailwind, fully working' },
  { emoji: '🚀', label: 'Deployer',   desc: 'Pushes to Vercel via API — returns a live URL' },
];

const features = [
  'Complete Next.js 14 app with App Router',
  'TypeScript + Tailwind CSS throughout',
  'All pages, components, and layouts',
  'Deployed live on Vercel with a real URL',
  'Supports Groq, Ollama, Gemini — your choice',
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 max-w-6xl mx-auto border-b border-gray-800">
        <div className="flex items-center gap-2 font-semibold text-white text-lg">
          ⚡ AI Builder
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login"  className="btn-ghost">Sign in</Link>
          <Link href="/signup" className="btn-primary">Start building free →</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="text-center py-24 px-6 max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-medium mb-6">
          ⚡ Powered by Groq · Llama 3.3 70B · Free
        </div>
        <h1 className="text-5xl font-bold text-white leading-tight mb-5">
          Describe it. <span className="text-brand-400">Build it.</span> Ship it.
        </h1>
        <p className="text-xl text-gray-400 mb-10 leading-relaxed max-w-2xl mx-auto">
          Type one prompt. Four AI agents collaborate to plan, architect, code, and deploy
          a complete Next.js app to Vercel — automatically.
        </p>
        <Link href="/signup" className="btn-primary px-8 py-3 text-base">
          Build your first app free →
        </Link>
      </section>

      {/* Pipeline */}
      <section className="py-16 px-6 max-w-5xl mx-auto">
        <h2 className="text-center text-xl font-semibold text-gray-300 mb-10">4 agents. 1 prompt. Live app.</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {stages.map((s, i) => (
            <div key={s.label} className="card-dark p-5 relative">
              {i < stages.length - 1 && (
                <div className="hidden md:block absolute -right-2 top-1/2 -translate-y-1/2 z-10 text-gray-600 text-lg">→</div>
              )}
              <div className="text-3xl mb-3">{s.emoji}</div>
              <div className="text-sm font-semibold text-white mb-1">
                <span className="text-gray-600 mr-1">{i + 1}.</span>{s.label}
              </div>
              <p className="text-xs text-gray-500 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* What you get */}
      <section className="py-16 px-6 max-w-3xl mx-auto">
        <div className="card-dark p-8">
          <h2 className="text-lg font-semibold text-white mb-5">What gets generated</h2>
          <div className="space-y-3">
            {features.map(item => (
              <div key={item} className="flex items-center gap-3 text-sm text-gray-300">
                <span className="text-brand-400 shrink-0">✓</span>
                {item}
              </div>
            ))}
          </div>
          <div className="mt-6">
            <Link href="/signup" className="btn-primary w-full justify-center py-3">
              Get started — it's free →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
