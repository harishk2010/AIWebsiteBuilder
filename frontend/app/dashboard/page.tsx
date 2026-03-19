'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Project, BuildStatus } from '@/lib/types';

// ── helpers ──────────────────────────────────────────────────────────────────
function getToken() {
  return document.cookie.split('; ').find(r => r.startsWith('token='))?.split('=')[1] || '';
}
function removeToken() {
  document.cookie = 'token=; path=/; max-age=0';
}

const STATUS_CFG: Record<BuildStatus, { label: string; color: string; dot: string }> = {
  pending:      { label: 'Pending',        color: 'text-gray-400 bg-gray-800',       dot: '⬤' },
  planning:     { label: 'Planning...',    color: 'text-purple-400 bg-purple-400/10', dot: '⬤' },
  architecting: { label: 'Architecting...',color: 'text-blue-400 bg-blue-400/10',    dot: '⬤' },
  coding:       { label: 'Coding...',      color: 'text-yellow-400 bg-yellow-400/10', dot: '⬤' },
  deploying:    { label: 'Deploying...',   color: 'text-orange-400 bg-orange-400/10', dot: '⬤' },
  done:         { label: 'Live ✓',         color: 'text-brand-400 bg-brand-400/10',  dot: '✓' },
  error:        { label: 'Failed ✗',       color: 'text-red-400 bg-red-400/10',      dot: '✗' },
};

const ACTIVE: BuildStatus[] = ['pending', 'planning', 'architecting', 'coding', 'deploying'];

const EXAMPLES = [
  'A todo app with categories, priorities, and dark mode',
  'A personal portfolio with hero, projects, and contact section',
  'A recipe app with search, categories, and ingredient lists',
  'An expense tracker with charts and monthly summaries',
  'A landing page for a SaaS product with pricing table',
];

// ── component ─────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [prompt, setPrompt] = useState('');
  const [building, setBuilding] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const showNotice = (type: 'ok' | 'err', msg: string) => {
    setNotice({ type, msg });
    setTimeout(() => setNotice(null), 3500);
  };

  const fetchProjects = useCallback(async () => {
    try {
      const res = await api.get('/build');
      setProjects(res.data);
    } catch { /* ignore — interceptor handles 401 */ }
    finally { setFetching(false); }
  }, []);

  useEffect(() => {
    if (!getToken()) { router.push('/login'); return; }
    fetchProjects();
    // Auto-refresh while any project is actively building
    const id = setInterval(() => {
      setProjects(prev => {
        if (prev.some(p => ACTIVE.includes(p.status))) { fetchProjects(); }
        return prev;
      });
    }, 4000);
    return () => clearInterval(id);
  }, [fetchProjects, router]);

  const handleBuild = async () => {
    if (!prompt.trim()) { showNotice('err', 'Enter a prompt first'); return; }
    setBuilding(true);
    try {
      const res = await api.post('/build', { prompt });
      showNotice('ok', 'Build started! Redirecting...');
      setPrompt('');
      setTimeout(() => router.push(`/build/${res.data.projectId}`), 800);
    } catch (err: any) {
      showNotice('err', err?.response?.data?.detail || 'Failed to start build');
    } finally { setBuilding(false); }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/build/${id}`);
      setProjects(p => p.filter(x => x.id !== id));
      showNotice('ok', 'Project deleted');
    } catch { showNotice('err', 'Delete failed'); }
  };

  const logout = () => { removeToken(); router.push('/login'); };

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Notice toast */}
      {notice && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg text-sm font-medium shadow-lg border transition-all
          ${notice.type === 'ok'
            ? 'bg-brand-500/10 border-brand-500/30 text-brand-400'
            : 'bg-red-500/10 border-red-500/30 text-red-400'}`}>
          {notice.msg}
        </div>
      )}

      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b border-gray-800 max-w-5xl mx-auto">
        <div className="flex items-center gap-2 font-semibold text-white text-lg">⚡ AI Builder</div>
        <div className="flex items-center gap-2">
          <Link href="/profile" className="btn-ghost text-sm">⚙ Settings</Link>
          <button onClick={logout} className="btn-ghost text-sm">← Logout</button>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 py-10">
        {/* Build prompt box */}
        <div className="card-dark p-6 mb-10">
          <h2 className="text-lg font-semibold text-white mb-1">Build a new app</h2>
          <p className="text-sm text-gray-500 mb-4">Describe what you want — AI agents will plan, code, and deploy it.</p>
          <textarea
            rows={3}
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleBuild(); }}
            placeholder="e.g. A todo app with categories, dark mode, and due dates"
            className="input-dark resize-none mb-3"
          />
          {/* Example prompts */}
          <div className="flex flex-wrap gap-2 mb-4">
            {EXAMPLES.map(p => (
              <button key={p} onClick={() => setPrompt(p)}
                className="text-xs px-3 py-1.5 rounded-full bg-gray-800 text-gray-400 hover:text-brand-400 hover:bg-gray-700 transition-colors max-w-xs truncate">
                {p}
              </button>
            ))}
          </div>
          <button onClick={handleBuild} disabled={building || !prompt.trim()} className="btn-primary">
            {building ? '⏳ Starting...' : '+ Build app'}
          </button>
          <p className="text-xs text-gray-600 mt-2">Tip: ⌘+Enter or Ctrl+Enter to submit</p>
        </div>

        {/* Projects list */}
        <h2 className="text-lg font-semibold text-white mb-4">Your projects</h2>
        {fetching ? (
          <div className="text-center py-10 text-gray-600 text-2xl animate-pulse">⏳</div>
        ) : projects.length === 0 ? (
          <div className="card-dark p-10 text-center text-gray-600 text-sm">
            No projects yet — build your first app above!
          </div>
        ) : (
          <div className="space-y-3">
            {projects.map(p => {
              const cfg = STATUS_CFG[p.status];
              const isActive = ACTIVE.includes(p.status);
              return (
                <div key={p.id} className="card-dark p-4 flex items-center gap-4 hover:border-gray-700 transition-colors">
                  <div className="flex-1 min-w-0">
                    <Link href={`/build/${p.id}`}
                      className="font-medium text-white hover:text-brand-400 transition-colors truncate block">
                      {p.name}
                    </Link>
                    <p className="text-xs text-gray-600 truncate mt-0.5">{p.prompt}</p>
                  </div>
                  <span className={`stage-badge ${cfg.color} ${isActive ? 'animate-pulse' : ''}`}>
                    {cfg.dot} {cfg.label}
                  </span>
                  {p.status === 'done' && p.deployUrl && (
                    <a href={p.deployUrl} target="_blank" rel="noopener noreferrer"
                      className="text-brand-400 hover:text-brand-300 transition-colors text-sm" title="View live app">
                      ↗
                    </a>
                  )}
                  <button onClick={() => handleDelete(p.id)}
                    className="text-gray-700 hover:text-red-400 transition-colors text-sm" title="Delete">
                    🗑
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
