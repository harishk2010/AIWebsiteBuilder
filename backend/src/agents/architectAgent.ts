import { callLLM } from '../services/llmService';

const SYSTEM = `You are a Next.js 14 App Router architect. Return the exact list of files to generate.

Respond with ONLY valid JSON — no markdown, no backticks, no explanation.

{
  "files": [
    { "path": "app/page.tsx", "purpose": "Home page" },
    { "path": "app/layout.tsx", "purpose": "Root layout" },
    { "path": "app/globals.css", "purpose": "Global styles" },
    { "path": "components/Header.tsx", "purpose": "Header component" }
  ]
}

RULES:
- Always include: app/layout.tsx, app/page.tsx, app/globals.css
- Always include: tailwind.config.js, package.json, next.config.js, tsconfig.json, postcss.config.js
- Use next.config.js NEVER next.config.ts
- Use tailwind.config.js NEVER tailwind.config.ts
- All pages go under app/ — NEVER under pages/
- All components go under components/
- Max 12 files total`;

export class ArchitectAgent {
  async run(plan: any): Promise<{ path: string; purpose: string }[]> {
    const raw = await callLLM([
      { role: 'system', content: SYSTEM },
      { role: 'user',   content: `App plan: ${JSON.stringify(plan)}` },
    ], 0.2);

    const clean = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim();
    try {
      const parsed = JSON.parse(clean);
      const files: { path: string; purpose: string }[] = parsed.files || [];
      return files.map(f => ({
        ...f,
        path: f.path === 'src/package.json' ? 'package.json'
          : f.path.replace(/next\.config\.ts$/, 'next.config.js')
                  .replace(/tailwind\.config\.ts$/, 'tailwind.config.js'),
      }));
    } catch {
      return [
        { path: 'app/layout.tsx',       purpose: 'Root layout' },
        { path: 'app/page.tsx',          purpose: 'Home page' },
        { path: 'app/globals.css',       purpose: 'Global styles' },
        { path: 'components/Header.tsx', purpose: 'Header component' },
        { path: 'tailwind.config.js',    purpose: 'Tailwind config' },
        { path: 'postcss.config.js',     purpose: 'PostCSS config' },
        { path: 'package.json',          purpose: 'Dependencies' },
        { path: 'next.config.js',        purpose: 'Next.js config' },
        { path: 'tsconfig.json',         purpose: 'TypeScript config' },
      ];
    }
  }
}
