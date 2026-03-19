import { callLLM } from '../services/llmService';
import { GeneratedFile } from '../types';

const SYSTEM = `You are a Next.js 14 App Router developer. Generate ONE file at a time.

CRITICAL OUTPUT RULES — violating any of these breaks the build:
1. Output ONLY raw file content. No markdown fences (\`\`\`), no explanations, no preamble.
2. ONLY allowed imports: react, next/link, next/image, next/navigation, next/font/google. NO other npm packages.
3. NEVER import from: lucide-react, framer-motion, axios, zod, clsx, react-icons, @heroicons/react, next/head, or ANY other package not listed above.
4. NEVER use <Head> or <title> or <meta> tags — App Router handles these in layout.tsx metadata only.
5. NEVER create files in pages/ — use app/ directory only (App Router).
6. Every component file MUST end with: export default function ComponentName() { ... }
7. Every page file MUST end with: export default function PageNamePage() { ... }
8. NEVER use "export function" without "default" — it MUST be "export default function".
9. Files using onClick/onChange/useState/useEffect/useRouter/useRef MUST have 'use client'; as the ABSOLUTE first line.
10. app/layout.tsx must NEVER have 'use client'.
11. Use Tailwind CSS classes only — no CSS modules, no style={{}} objects.
12. For icons: Unicode characters (→ ✓ ⚡ ★ etc.) or simple inline <svg> — never icon libraries.
13. For links between pages: <Link href="/path"> from next/link — never <a href>.`;

export class CoderAgent {
  async generateFile(
    filePath: string,
    purpose: string,
    plan: any,
    allFiles: { path: string; purpose: string }[],
    generatedSoFar: GeneratedFile[],
  ): Promise<string> {
    const existingCode = generatedSoFar
      .filter(f => f.path.endsWith('.tsx') || f.path.endsWith('.ts'))
      .map(f => `// FILE: ${f.path}\n${f.content.slice(0, 1000)}`)
      .join('\n\n---\n\n');

    const isComponent = filePath.startsWith('components/');
    const fnName = filePath.split('/').pop()?.replace('.tsx','') ?? 'Component';
    const reminder = isComponent
      ? `REMINDER: This file MUST end with "export default function ${fnName}() { ... }"`
      : filePath.endsWith('page.tsx')
      ? `REMINDER: This file MUST end with "export default function ${fnName.charAt(0).toUpperCase()+fnName.slice(1)}Page() { ... }"`
      : '';

    const context = `App: "${plan.appName}" — ${plan.description}
Pages: ${plan.pages?.join(', ')}
Features: ${plan.features?.join(', ')}
Components: ${plan.components?.join(', ')}
Styling: ${plan.styling}
All project files: ${allFiles.map(f => f.path).join(', ')}
${reminder}
${existingCode ? `\nALREADY GENERATED (match interfaces exactly):\n${existingCode}` : ''}`;

    return callLLM([
      { role: 'system', content: SYSTEM },
      { role: 'user',   content: `Generate file: ${filePath}\nPurpose: ${purpose}\n\n${context}` },
    ], 0.2);
  }

  async run(plan: any, fileList: { path: string; purpose: string }[]): Promise<GeneratedFile[]> {
    const files: GeneratedFile[] = [];
    for (const file of fileList) {
      console.log(`  Coding: ${file.path}`);
      try {
        const content = await this.generateFile(file.path, file.purpose, plan, fileList, files);
        files.push({ path: file.path, content });
        await new Promise(r => setTimeout(r, 700));
      } catch (err: any) {
        console.error(`  Failed: ${file.path} — ${err.message}`);
        files.push({ path: file.path, content: `// Error generating ${file.path}: ${err.message}` });
      }
    }
    return files;
  }
}
