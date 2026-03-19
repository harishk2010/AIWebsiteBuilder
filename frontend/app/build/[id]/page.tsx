'use client';
import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Project, BuildStatus, GeneratedFile } from '@/lib/types';

// ── helpers ──────────────────────────────────────────────────────────────────
function getToken() {
  return document.cookie.split('; ').find(r => r.startsWith('token='))?.split('=')[1] || '';
}

const STAGES: { key: BuildStatus; label: string; desc: string }[] = [
  { key: 'planning',     label: 'Planning',     desc: 'Breaking prompt into pages, features & components' },
  { key: 'architecting', label: 'Architecting', desc: 'Designing the file structure' },
  { key: 'coding',       label: 'Coding',       desc: 'Writing every file with the AI model' },
  { key: 'deploying',    label: 'Deploying',    desc: 'Pushing to Vercel via API' },
];

const STAGE_ORDER: BuildStatus[] = ['pending','planning','architecting','coding','deploying','done','error'];
const ACTIVE: BuildStatus[] = ['pending','planning','architecting','coding','deploying'];

function stageIdx(s: BuildStatus) { return STAGE_ORDER.indexOf(s); }

// ── language detect for syntax highlight label ────────────────────────────────
function langLabel(path: string): string {
  if (path.endsWith('.tsx') || path.endsWith('.ts')) return 'TypeScript';
  if (path.endsWith('.css')) return 'CSS';
  if (path.endsWith('.json')) return 'JSON';
  if (path.endsWith('.js')) return 'JavaScript';
  return 'Text';
}

// ── component ─────────────────────────────────────────────────────────────────
export default function BuildPage() {
  const { id } = useParams<{ id: string }>();
  const router  = useRouter();
  const [project, setProject]       = useState<Project | null>(null);
  const [selectedFile, setSelected] = useState<GeneratedFile | null>(null);
  const [copied, setCopied]         = useState(false);
  const [notice, setNotice]         = useState('');

  const showNotice = (msg: string) => { setNotice(msg); setTimeout(() => setNotice(''), 2500); };

  const poll = useCallback(async () => {
    try {
      const res  = await api.get(`/build/${id}/status`);
      const data = res.data;
      const proj: Project = {
        id:        data.projectId,
        name:      data.plan?.appName || 'Building...',
        prompt:    '',
        status:    data.status,
        plan:      data.plan   || null,
        files:     data.files  || null,
        deployUrl: data.deployUrl || null,
        error:     data.error  || null,
        created_at: '',
      };
      setProject(proj);
      // Auto-select first file once available
      if (data.files?.length) {
        setSelected(prev => prev ?? data.files[0]);
      }
      // Keep polling while active
      if (ACTIVE.includes(data.status)) {
        setTimeout(poll, 3000);
      }
    } catch (err: any) {
      if (err.response?.status === 404) router.push('/dashboard');
    }
  }, [id, router]);

  useEffect(() => {
    if (!getToken()) { router.push('/login'); return; }
    poll();
  }, [poll, router]);

  const copyFile = async () => {
    if (!selectedFile) return;
    await navigator.clipboard.writeText(selectedFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    showNotice('Copied to clipboard');
  };

  if (!project) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-gray-500 text-2xl animate-pulse">⏳</div>
      </div>
    );
  }

  const curIdx  = stageIdx(project.status);
  const isDone  = project.status === 'done';
  const isError = project.status === 'error';
  const isActive = !isDone && !isError;

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Notice */}
      {notice && (
        <div className="fixed top-4 right-4 z-50 px-4 py-2 bg-brand-500/10 border border-brand-500/30 text-brand-400 text-sm rounded-lg">
          {notice}
        </div>
      )}

      {/* Nav */}
      <nav className="flex items-center gap-4 px-6 py-4 border-b border-gray-800">
        <Link href="/dashboard" className="text-gray-500 hover:text-gray-300 transition-colors text-sm">← Back</Link>
        <div className="flex items-center gap-2 font-semibold text-white">
          ⚡ {project.plan?.appName || 'Building...'}
        </div>
        {isDone && project.deployUrl && (
          <a href={project.deployUrl} target="_blank" rel="noopener noreferrer"
            className="ml-auto btn-primary text-sm">
            ↗ View live app
          </a>
        )}
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT — pipeline + plan */}
        <div className="space-y-4">
          {/* Pipeline tracker */}
          <div className="card-dark p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-4">Build pipeline</h3>
            <div className="space-y-4">
              {STAGES.map(stage => {
                const done   = curIdx > stageIdx(stage.key) || isDone;
                const active = project.status === stage.key;
                return (
                  <div key={stage.key} className="flex items-start gap-3">
                    <div className="mt-0.5 shrink-0 text-base">
                      {done   ? <span className="text-brand-400">✓</span>
                       : active ? <span className="text-yellow-400 animate-pulse">●</span>
                       :          <span className="text-gray-700">○</span>}
                    </div>
                    <div>
                      <div className={`text-sm font-medium ${done ? 'text-white' : active ? 'text-yellow-400' : 'text-gray-600'}`}>
                        {stage.label}
                      </div>
                      <div className="text-xs text-gray-600">{stage.desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {isDone && (
              <div className="mt-4 p-3 bg-brand-500/10 border border-brand-500/20 rounded-lg">
                <p className="text-sm text-brand-400 font-medium">✅ Build complete!</p>
                {project.deployUrl && (
                  <a href={project.deployUrl} target="_blank" rel="noopener noreferrer"
                    className="text-xs text-brand-300 hover:underline mt-1 block truncate">
                    {project.deployUrl}
                  </a>
                )}
              </div>
            )}
            {isError && (
              <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                <p className="text-sm text-red-400 font-medium">✗ Build failed</p>
                <p className="text-xs text-red-300 mt-1 break-words">{project.error}</p>
              </div>
            )}
          </div>

          {/* Plan summary */}
          {project.plan && (
            <div className="card-dark p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-3">Plan</h3>
              <p className="text-xs text-gray-500 mb-3">{project.plan.description}</p>
              <div className="space-y-3">
                <div>
                  <p className="text-xs font-medium text-gray-500 mb-1">Pages</p>
                  <div className="flex flex-wrap gap-1">
                    {project.plan.pages.map(p => (
                      <span key={p} className="text-xs px-2 py-0.5 bg-gray-800 text-gray-400 rounded">{p}</span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500 mb-1">Features</p>
                  <div className="flex flex-wrap gap-1">
                    {project.plan.features.map(f => (
                      <span key={f} className="text-xs px-2 py-0.5 bg-gray-800 text-gray-400 rounded">{f}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT — file explorer + code viewer */}
        <div className="lg:col-span-2">
          {project.files && project.files.length > 0 ? (
            <div className="card-dark overflow-hidden">
              <div className="flex border-b border-gray-800" style={{ minHeight: '560px' }}>
                {/* File list */}
                <div className="w-48 shrink-0 border-r border-gray-800 py-2 overflow-y-auto" style={{ maxHeight: '600px' }}>
                  <p className="px-3 pb-2 text-xs text-gray-600 font-medium uppercase tracking-wider">
                    {project.files.length} files
                  </p>
                  {project.files.map(f => (
                    <button key={f.path} onClick={() => setSelected(f)}
                      className={`w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs transition-colors
                        ${selectedFile?.path === f.path
                          ? 'bg-gray-800 text-brand-400'
                          : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/50'}`}>
                      <span className="shrink-0">📄</span>
                      <span className="truncate">{f.path}</span>
                    </button>
                  ))}
                </div>

                {/* Code viewer */}
                <div className="flex-1 min-w-0 flex flex-col">
                  {selectedFile ? (
                    <>
                      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800 shrink-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500 font-mono">{selectedFile.path}</span>
                          <span className="text-xs px-1.5 py-0.5 bg-gray-800 text-gray-500 rounded">
                            {langLabel(selectedFile.path)}
                          </span>
                        </div>
                        <button onClick={copyFile} className="btn-ghost text-xs py-1">
                          {copied ? '✓ Copied' : '⎘ Copy'}
                        </button>
                      </div>
                      <pre className="flex-1 p-4 text-xs text-gray-300 font-mono overflow-auto leading-relaxed whitespace-pre-wrap"
                        style={{ maxHeight: '540px' }}>
                        {selectedFile.content}
                      </pre>
                    </>
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-700 text-sm">
                      Select a file to view its content
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="card-dark p-12 text-center">
              {isActive ? (
                <div className="space-y-3">
                  <div className="text-4xl animate-pulse">
                    {project.status === 'planning'     && '🧠'}
                    {project.status === 'architecting' && '🏗️'}
                    {project.status === 'coding'       && '💻'}
                    {project.status === 'deploying'    && '🚀'}
                    {project.status === 'pending'      && '⏳'}
                  </div>
                  <p className="text-gray-500 text-sm">
                    {project.status === 'planning'     && 'Planning your app...'}
                    {project.status === 'architecting' && 'Designing file structure...'}
                    {project.status === 'coding'       && 'Writing your app files...'}
                    {project.status === 'deploying'    && 'Deploying to Vercel...'}
                    {project.status === 'pending'      && 'Starting up...'}
                  </p>
                  <p className="text-gray-700 text-xs">This page auto-updates every 3 seconds</p>
                </div>
              ) : (
                <p className="text-gray-600 text-sm">No files generated yet</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
