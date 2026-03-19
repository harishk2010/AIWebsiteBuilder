import { ProjectModel } from '../models/Project';
import { UserModel }     from '../models/User';
import { PlannerAgent }   from './plannerAgent';
import { ArchitectAgent } from './architectAgent';
import { CoderAgent }     from './coderAgent';
import { DeployerAgent }  from './deployerAgent';
import { GeneratedFile }  from '../types';

const BANNED_IMPORTS = new Set([
  'next/head','next/router','next/app','next/app-router','next/client','next/server-components',
  'react-hook-form','framer-motion','react-icons','axios','zod','lodash','date-fns',
  'chart.js','recharts','@headlessui/react','@radix-ui/react-dialog','clsx','tailwind-merge',
  'class-variance-authority','lucide-react','@heroicons/react','react-query',
  '@tanstack/react-query','react-router-dom','react-router','react-helmet',
  'styled-components','@emotion/react','@emotion/styled','react-spring',
  'react-transition-group','react-toastify',
]);

function resolveImport(fromFile: string, imp: string): string {
  if (imp.startsWith('@/')) return imp.replace('@/', '');
  const dir = fromFile.includes('/') ? fromFile.split('/').slice(0, -1) : [];
  const resolved = [...dir];
  for (const part of imp.split('/')) {
    if (part === '..') resolved.pop();
    else if (part !== '.') resolved.push(part);
  }
  return resolved.join('/');
}

function postProcess(files: GeneratedFile[], plan: any): GeneratedFile[] {
  // STEP 1: Strip markdown fences
  files = files.map(f => {
    let c = f.content.trim();
    c = c.replace(/^```[a-zA-Z]*\r?\n?/gi, '').replace(/\r?\n?```\s*$/gi, '');
    c = c.replace(/\r?\n```[a-zA-Z]*\r?\n/g, '\n').replace(/\r?\n```\r?\n/g, '\n');
    return { ...f, content: c.trim() };
  });

  // STEP 2: Strip file-heading comments
  files = files.map(f => {
    let c = f.content.trim();
    c = c.replace(/^\/\/\s*[\w/._-]+\.(tsx?|jsx?|css|json)\s*\r?\n/i, '');
    c = c.replace(/^\/\*\s*[\w/._-]+\.(tsx?|jsx?|css|json)\s*\*\/\s*\r?\n/i, '');
    c = c.replace(/^#\s*[\w/._-]+\.(tsx?|jsx?|css|json)\s*\r?\n/i, '');
    c = c.replace(/^[\w/._-]+\.(json|ts|tsx|js|jsx|css)\s*\r?\n/i, '');
    return { ...f, content: c.trim() };
  });

  // STEP 3: Strip ALL 'use client' variants (re-added correctly in step 10)
  files = files.map(f => {
    if (!f.path.endsWith('.tsx') && !f.path.endsWith('.ts')) return f;
    let c = f.content;
    c = c.replace(/^import\s+.*useClient.*\r?\n/m, '');
    c = c.replace(/^\s*useClient\(\);\s*\r?\n/gm, '');
    c = c.replace(/^['"]use client['"];\s*\r?\n/gm, '');
    c = c.replace(/^use client;\s*\r?\n/gm, '');
    c = c.replace(/^use client\s*\r?\n/gm, '');
    return { ...f, content: c.trim() };
  });

  // STEP 4: Truncate multi-file concatenation
  files = files.map(f => {
    let c = f.content.trim();
    const m = c.match(/\n(\/\/\s*(app|components|pages|lib|styles)\/|\/\*\s*(app|components)\/)/);
    if (m?.index) c = c.slice(0, m.index).trim();
    return { ...f, content: c };
  });

  // STEP 5: Force-override all config files
  const setFile = (path: string, content: string) => {
    const idx = files.findIndex(f => f.path === path);
    if (idx >= 0) files[idx].content = content; else files.push({ path, content });
  };
  const replaceFile = (oldPath: string, newPath: string, content: string) => {
    const idx = files.findIndex(f => f.path === oldPath || f.path === newPath);
    if (idx >= 0) files[idx] = { path: newPath, content }; else files.push({ path: newPath, content });
  };

  setFile('tsconfig.json', JSON.stringify({
    compilerOptions: {
      lib: ['dom','dom.iterable','esnext'], allowJs: true, skipLibCheck: true,
      strict: true, noEmit: true, esModuleInterop: true, module: 'esnext',
      moduleResolution: 'bundler', resolveJsonModule: true, isolatedModules: true,
      jsx: 'preserve', incremental: true, plugins: [{ name: 'next' }],
      paths: { '@/*': ['./*'] },
    },
    include: ['next-env.d.ts','**/*.ts','**/*.tsx','.next/types/**/*.ts'],
    exclude: ['node_modules'],
  }, null, 2));

  replaceFile('next.config.ts','next.config.js',
    `/** @type {import('next').NextConfig} */\nconst nextConfig = { images: { unoptimized: true } };\nmodule.exports = nextConfig;\n`);

  replaceFile('tailwind.config.ts','tailwind.config.js',
    `/** @type {import('tailwindcss').Config} */\nmodule.exports = {\n  content: ['./app/**/*.{js,ts,jsx,tsx,mdx}','./components/**/*.{js,ts,jsx,tsx,mdx}'],\n  theme: { extend: {} },\n  plugins: [],\n};\n`);

  setFile('postcss.config.js', `module.exports = { plugins: { tailwindcss: {}, autoprefixer: {} } };\n`);

  setFile('package.json', JSON.stringify({
    name: plan.appName.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
    version: '0.1.0', private: true,
    scripts: { dev: 'next dev', build: 'next build', start: 'next start', lint: 'next lint' },
    dependencies: { next: '14.2.29', react: '^18', 'react-dom': '^18' },
    devDependencies: {
      typescript: '^5', '@types/node': '^20', '@types/react': '^18', '@types/react-dom': '^18',
      tailwindcss: '^3.4.1', autoprefixer: '^10.0.1', postcss: '^8',
    },
  }, null, 2));

  setFile('app/globals.css', '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n');

  setFile('app/layout.tsx', [
    `import type { Metadata } from 'next';`,
    `import './globals.css';`,
    ``,
    `export const metadata: Metadata = {`,
    `  title: '${plan.appName}',`,
    `  description: '${plan.description}',`,
    `};`,
    ``,
    `export default function RootLayout({ children }: { children: React.ReactNode }) {`,
    `  return (`,
    `    <html lang="en">`,
    `      <body className="min-h-screen bg-white text-gray-900 antialiased">{children}</body>`,
    `    </html>`,
    `  );`,
    `}`,
    ``,
  ].join('\n'));

  // STEP 6: Fix Pages Router patterns + remove <Head>
  files = files.map(f => {
    if (!f.path.endsWith('.tsx') && !f.path.endsWith('.ts')) return f;
    f.content = f.content.replace(/router\.push\(\s*\{\s*pathname\s*:\s*['"]([^'"]+)['"]\s*,?[^}]*\}\s*\)/g, (_, p) => `router.push('${p}')`);
    f.content = f.content.replace(/from\s+['"]next\/router['"]/g, `from 'next/navigation'`);
    f.content = f.content.replace(/import\s+\{\s*Link\s*\}\s+from\s+['"]next\/link['"]/g, `import Link from 'next/link'`);
    f.content = f.content.replace(/import\s+\{\s*Image\s*\}\s+from\s+['"]next\/image['"]/g, `import Image from 'next/image'`);
    f.content = f.content.replace(/^import\s+Head\s+from\s+['"]next\/head['"];\n?/gm, '');
    f.content = f.content.replace(/<Head>[\s\S]*?<\/Head>/g, '');
    return f;
  });

  // STEP 7: Fix missing default exports on pages AND components
  files = files.map(f => {
    if (!f.path.endsWith('.tsx')) return f;
    if (f.path === 'app/layout.tsx') return f;
    if (f.content.includes('export default')) return f;
    const isPage      = f.path.startsWith('app/') && f.path.endsWith('page.tsx');
    const isComponent = f.path.startsWith('components/');
    if (!isPage && !isComponent) return f;
    const filename = f.path.split('/').pop()?.replace('.tsx','') ?? 'Component';
    const fnName = filename === 'page'
      ? (f.path.split('/').slice(-2,-1)[0] ?? 'Index').replace(/[^a-zA-Z0-9]/g,'') + 'Page'
      : filename.charAt(0).toUpperCase() + filename.slice(1);
    const namedMatch = f.content.match(/^export\s+function\s+([A-Z][a-zA-Z0-9]*)/m);
    if (namedMatch) {
      f.content = f.content.replace(/^export\s+function\s+([A-Z][a-zA-Z0-9]*)/m, 'export default function $1');
      return f;
    }
    const stub = isPage
      ? `\n\nexport default function ${fnName}() {\n  return <div className="p-8"><h1 className="text-2xl font-bold">${fnName.replace('Page','')}</h1></div>;\n}\n`
      : `\n\nexport default function ${fnName}({ ...props }: Record<string, unknown>) {\n  return <div className="p-4">{/* ${fnName} */}</div>;\n}\n`;
    f.content += stub;
    return f;
  });

  // STEP 8: Strip broken imports
  const allPaths = new Set(files.map(f => f.path.replace(/^\//, '').replace(/\.(tsx|ts|js|jsx)$/, '')));
  files = files.map(f => {
    if (!f.path.endsWith('.tsx') && !f.path.endsWith('.ts')) return f;
    const lines = f.content.split('\n').filter(line => {
      const m = line.match(/^import\s+.*from\s+['"]([^'"]+)['"]/);
      if (!m) return true;
      const imp = m[1];
      if (!imp.startsWith('.') && !imp.startsWith('@/')) return true;
      const resolved = resolveImport(f.path, imp).replace(/\.(tsx|ts|js|jsx)$/, '');
      return allPaths.has(resolved);
    });
    return { ...f, content: lines.join('\n') };
  });

  // STEP 8.5: Re-add missing component imports
  files = files.map(f => {
    if (!f.path.endsWith('.tsx')) return f;
    const used = [...f.content.matchAll(/<([A-Z][a-zA-Z]+)[\s/>]/g)]
      .map(m => m[1]).filter((n, i, a) => a.indexOf(n) === i);
    const missing = used.filter(n =>
      !f.content.includes(`import ${n}`) &&
      !f.content.includes(`import { ${n}`) &&
      !f.content.includes(`import {${n}`)
    );
    for (const name of missing) {
      const match = files.find(o => o.path.endsWith(`/${name}.tsx`) || o.path === `components/${name}.tsx`);
      if (match) {
        f.content = `import ${name} from '@/${match.path.replace(/\.(tsx|ts)$/, '')}';\n` + f.content;
      } else {
        f.content = f.content.replace(
          new RegExp(`<${name}[^/]*/?>|<${name}[^>]*>[\\s\\S]*?<\\/${name}>`, 'g'),
          `<div className="p-4">{/* ${name} */}</div>`
        );
      }
    }
    return f;
  });

  // STEP 9: Strip banned external package imports
  files = files.map(f => {
    if (!f.path.endsWith('.tsx') && !f.path.endsWith('.ts')) return f;
    const lines = f.content.split('\n').filter(line => {
      const m = line.match(/^import\s+.*from\s+['"]([^'"]+)['"]/);
      if (!m) return true;
      const pkg = m[1];
      if (pkg.startsWith('.') || pkg.startsWith('@/')) return true;
      if (['react','react-dom','next'].includes(pkg)) return true;
      if (pkg.startsWith('next/')) {
        if (BANNED_IMPORTS.has(pkg)) { console.log(`  Strip banned: ${pkg}`); return false; }
        return true;
      }
      if (BANNED_IMPORTS.has(pkg)) { console.log(`  Strip banned: ${pkg}`); return false; }
      if (!pkg.startsWith('@types/')) { console.log(`  Strip unknown: ${pkg}`); return false; }
      return true;
    });
    return { ...f, content: lines.join('\n') };
  });

  // STEP 10: Auto-add 'use client' where needed
  files = files.map(f => {
    if (!f.path.endsWith('.tsx') && !f.path.endsWith('.ts')) return f;
    if (f.path === 'app/layout.tsx') return f;
    const needs = ['useState','useEffect','useRouter','useRef','useCallback','useMemo',
      'useContext','useSearchParams','usePathname','onClick','onChange','onSubmit','onKeyDown','onKeyUp']
      .some(h => f.content.includes(h));
    return needs ? { ...f, content: `'use client';\n${f.content}` } : f;
  });

  // STEP 11: Wrap useSearchParams in Suspense
  files = files.map(f => {
    if (!f.path.endsWith('.tsx') || !f.content.includes('useSearchParams') || f.content.includes('Suspense')) return f;
    f.content = f.content.replace(/^import\s+\{([^}]+)\}\s+from\s+'react'/m, (_, i) =>
      i.includes('Suspense') ? _ : `import {${i}, Suspense } from 'react'`);
    if (!f.content.includes('Suspense')) {
      const d = f.content.startsWith("'use client'") ? "'use client';\n" : '';
      const rest = f.content.startsWith("'use client'") ? f.content.slice("'use client';".length).trimStart() : f.content;
      f.content = `${d}import { Suspense } from 'react';\n${rest}`;
    }
    return f;
  });

  // STEP 12: Final fence sweep
  files = files.map(f => {
    let c = f.content.trim();
    c = c.replace(/^```[a-zA-Z]*\r?\n?/i, '').replace(/\r?\n?```\s*$/i, '');
    return { ...f, content: c.trim() };
  });

  return files;
}

export class BuildPipeline {
  private log: string[] = [];

  private emit(projectId: string, msg: string) {
    const line = `[${new Date().toISOString()}] ${msg}`;
    this.log.push(line);
    console.log(`[${projectId}] ${msg}`);
  }

  async run(projectId: string, prompt: string, userId: string): Promise<void> {
    this.log = [];
    try {
      // Fetch user's personal Vercel token upfront
      const userRow = await UserModel.getVercelToken(userId);
      const userVercelToken = userRow?.vercel_token ?? null;
      if (userVercelToken) {
        this.emit(projectId, 'Using your personal Vercel token for deployment');
      }

      // Stage 1: Planning
      this.emit(projectId, 'Stage 1: Planning...');
      await ProjectModel.updateStatus(projectId, 'planning');
      const plan = await new PlannerAgent().run(prompt);
      await ProjectModel.updateStatus(projectId, 'planning', { plan });
      this.emit(projectId, `  Plan: "${plan.appName}" — ${plan.pages?.length ?? 0} pages`);

      // Stage 2: Architecting
      this.emit(projectId, 'Stage 2: Architecting...');
      await ProjectModel.updateStatus(projectId, 'architecting');
      const fileList = await new ArchitectAgent().run(plan);
      this.emit(projectId, `  Files to generate: ${fileList.length}`);

      // Stage 3: Coding
      this.emit(projectId, 'Stage 3: Coding...');
      await ProjectModel.updateStatus(projectId, 'coding');
      let files: GeneratedFile[] = await new CoderAgent().run(plan, fileList);

      // Post-processing
      this.emit(projectId, 'Post-processing files...');
      files = postProcess(files, plan);
      this.emit(projectId, `  ${files.length} files ready`);
      await ProjectModel.updateStatus(projectId, 'coding', { files });

      // Stage 4: Deploy — pass user's personal token
      this.emit(projectId, 'Stage 4: Deploying...');
      await ProjectModel.updateStatus(projectId, 'deploying');
      const { deployUrl, vercelId } = await new DeployerAgent().run(
        plan.appName, files, userVercelToken
      );
      this.emit(projectId, `  Live: ${deployUrl}`);

      await ProjectModel.updateStatus(projectId, 'done', { deploy_url: deployUrl, vercel_id: vercelId });
      this.emit(projectId, '✅ Build complete!');

    } catch (err: any) {
      this.emit(projectId, `❌ Build failed: ${err.message}`);
      if (err.cause) this.emit(projectId, `   Cause: ${err.cause}`);
      console.error(`[${projectId}] Full error:`, err);
      await ProjectModel.updateStatus(projectId, 'error', { error: err.message });
    }
  }
}
