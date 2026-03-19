'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';

function getToken() {
  if (typeof document === 'undefined') return '';
  return document.cookie.split('; ').find(r => r.startsWith('token='))?.split('=')[1] || '';
}

type Notice = { type: 'ok' | 'err'; msg: string } | null;

export default function ProfilePage() {
  const router = useRouter();

  // Profile state
  const [profile, setProfile]       = useState({ name: '', email: '', hasVercelToken: false, vercelTokenHint: '' });
  const [loading, setLoading]       = useState(true);
  const [notice, setNotice]         = useState<Notice>(null);

  // Edit profile
  const [editName, setEditName]     = useState('');
  const [editEmail, setEditEmail]   = useState('');
  const [savingProfile, setSaving]  = useState(false);

  // Change password
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [savingPw, setSavingPw]     = useState(false);

  // Vercel token
  const [vercelInput, setVercelInput] = useState('');
  const [savingVercel, setSavingVercel] = useState(false);
  const [showToken, setShowToken]     = useState(false);

  const flash = (type: 'ok' | 'err', msg: string) => {
    setNotice({ type, msg });
    setTimeout(() => setNotice(null), 3500);
  };

  useEffect(() => {
    if (!getToken()) { router.push('/login'); return; }
    api.get('/profile').then(res => {
      setProfile(res.data);
      setEditName(res.data.name);
      setEditEmail(res.data.email);
    }).catch(() => router.push('/login'))
    .finally(() => setLoading(false));
  }, [router]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/profile', { name: editName, email: editEmail });
      setProfile(p => ({ ...p, name: res.data.name, email: res.data.email }));
      flash('ok', 'Profile updated ✓');
    } catch (err: any) {
      flash('err', err?.response?.data?.detail || 'Update failed');
    } finally { setSaving(false); }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.next !== pw.confirm) { flash('err', 'New passwords do not match'); return; }
    if (pw.next.length < 8)     { flash('err', 'Password must be at least 8 characters'); return; }
    setSavingPw(true);
    try {
      await api.put('/profile/password', { currentPassword: pw.current, newPassword: pw.next });
      setPw({ current: '', next: '', confirm: '' });
      flash('ok', 'Password changed ✓');
    } catch (err: any) {
      flash('err', err?.response?.data?.detail || 'Password change failed');
    } finally { setSavingPw(false); }
  };

  const saveVercelToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vercelInput.trim()) { flash('err', 'Enter your Vercel token'); return; }
    setSavingVercel(true);
    try {
      const res = await api.put('/profile/vercel', { token: vercelInput.trim() });
      setProfile(p => ({ ...p, hasVercelToken: true, vercelTokenHint: res.data.hint }));
      setVercelInput('');
      flash('ok', 'Vercel token saved — your builds will deploy to your own Vercel ✓');
    } catch (err: any) {
      flash('err', err?.response?.data?.detail || 'Failed to save token');
    } finally { setSavingVercel(false); }
  };

  const removeVercelToken = async () => {
    if (!confirm('Remove your Vercel token? Builds will use mock deploy mode.')) return;
    try {
      await api.delete('/profile/vercel');
      setProfile(p => ({ ...p, hasVercelToken: false, vercelTokenHint: '' }));
      flash('ok', 'Vercel token removed');
    } catch {
      flash('err', 'Failed to remove token');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-gray-500 text-2xl animate-pulse">⏳</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Notice */}
      {notice && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg text-sm font-medium shadow-lg border
          ${notice.type === 'ok'
            ? 'bg-brand-500/10 border-brand-500/30 text-brand-400'
            : 'bg-red-500/10 border-red-500/30 text-red-400'}`}>
          {notice.msg}
        </div>
      )}

      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b border-gray-800 max-w-3xl mx-auto">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="text-gray-500 hover:text-gray-300 text-sm transition-colors">← Dashboard</Link>
          <span className="text-gray-700">|</span>
          <span className="font-semibold text-white">⚡ AI Builder</span>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-6 py-10 space-y-6">
        <h1 className="text-2xl font-bold text-white">Account settings</h1>

        {/* ── Section 1: Profile ─────────────────────────────────────────── */}
        <div className="card-dark p-6">
          <h2 className="text-base font-semibold text-white mb-4">Profile</h2>
          <form onSubmit={saveProfile} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Full name</label>
              <input type="text" required className="input-dark" value={editName}
                onChange={e => setEditName(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Email</label>
              <input type="email" required className="input-dark" value={editEmail}
                onChange={e => setEditEmail(e.target.value)} />
            </div>
            <button type="submit" disabled={savingProfile} className="btn-primary">
              {savingProfile ? 'Saving...' : 'Save profile'}
            </button>
          </form>
        </div>

        {/* ── Section 2: Vercel Token ────────────────────────────────────── */}
        <div className="card-dark p-6">
          <div className="flex items-start justify-between mb-1">
            <h2 className="text-base font-semibold text-white">Vercel deployment token</h2>
            {profile.hasVercelToken && (
              <span className="text-xs px-2 py-1 bg-brand-500/10 border border-brand-500/20 text-brand-400 rounded-full">
                ✓ Connected
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500 mb-4">
            Set your own Vercel token so your built apps deploy to <strong className="text-gray-300">your</strong> Vercel account.
            Without this, builds use mock deploy mode.
          </p>

          {profile.hasVercelToken ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-gray-800 rounded-lg">
                <span className="text-gray-400 text-sm font-mono flex-1">
                  {showToken ? profile.vercelTokenHint : '••••••••••••••••••••••••••••' + profile.vercelTokenHint?.slice(-4)}
                </span>
                <button onClick={() => setShowToken(!showToken)} className="text-gray-500 hover:text-gray-300 text-xs">
                  {showToken ? 'Hide' : 'Show'}
                </button>
              </div>
              <div className="flex gap-2">
                <button onClick={removeVercelToken} className="btn-ghost text-red-400 hover:text-red-300 text-sm">
                  🗑 Remove token
                </button>
                <button onClick={() => setProfile(p => ({ ...p, hasVercelToken: false }))}
                  className="btn-ghost text-sm">
                  ✏ Replace token
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={saveVercelToken} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Vercel token
                  <a href="https://vercel.com/account/tokens" target="_blank" rel="noopener noreferrer"
                    className="ml-2 text-brand-400 hover:underline text-xs font-normal">
                    Get one at vercel.com/account/tokens ↗
                  </a>
                </label>
                <div className="relative">
                  <input
                    type={showToken ? 'text' : 'password'}
                    className="input-dark pr-16"
                    placeholder="Paste your Vercel token here"
                    value={vercelInput}
                    onChange={e => setVercelInput(e.target.value)}
                  />
                  <button type="button" onClick={() => setShowToken(!showToken)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 text-xs">
                    {showToken ? 'Hide' : 'Show'}
                  </button>
                </div>
                <p className="text-xs text-gray-600 mt-1">
                  Your token is stored securely and only used for your deployments.
                </p>
              </div>
              <button type="submit" disabled={savingVercel || !vercelInput.trim()} className="btn-primary">
                {savingVercel ? 'Saving...' : '💾 Save Vercel token'}
              </button>
            </form>
          )}
        </div>

        {/* ── Section 3: Change Password ─────────────────────────────────── */}
        <div className="card-dark p-6">
          <h2 className="text-base font-semibold text-white mb-4">Change password</h2>
          <form onSubmit={savePassword} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Current password</label>
              <input type="password" required className="input-dark" placeholder="••••••••"
                value={pw.current} onChange={e => setPw({ ...pw, current: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">New password</label>
              <input type="password" required className="input-dark" placeholder="Min. 8 characters"
                value={pw.next} onChange={e => setPw({ ...pw, next: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Confirm new password</label>
              <input type="password" required className="input-dark" placeholder="Repeat new password"
                value={pw.confirm} onChange={e => setPw({ ...pw, confirm: e.target.value })} />
            </div>
            <button type="submit" disabled={savingPw} className="btn-primary">
              {savingPw ? 'Updating...' : '🔒 Update password'}
            </button>
          </form>
        </div>

        {/* Account info */}
        <p className="text-xs text-gray-700 text-center">
          Signed in as <span className="text-gray-500">{profile.email}</span>
        </p>
      </main>
    </div>
  );
}
