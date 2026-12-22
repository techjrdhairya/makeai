import { useCallback, useEffect, useState } from 'react';
import { Check, Code2, Copy, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { api, getTokens } from './api';
import { useAuth } from './auth';
import { signOutUser } from './firebase';
import { GoogleButton } from './GoogleButton';
import { Builder, BotForm } from './Builder';
import { Link, useLocation } from './router';
import { BotAvatar } from './BotLogo';

type Row = { slug: string; name: string; chats?: number; logo?: string; needsKey?: boolean };
const tok = (slug: string) => getTokens()[slug];   // chatbots made on this device can be managed without signing in

export function Dashboard() {
  const { user, loading } = useAuth(); const loc = useLocation();
  const [rows, setRows] = useState<Row[] | null>(null); const [err, setErr] = useState('');
  const [confirm, setConfirm] = useState(''); const [copied, setCopied] = useState(''); const [edit, setEdit] = useState<BotForm | null>(null);
  const editSlug = new URLSearchParams(loc.split('?')[1] || '').get('edit');

  const load = useCallback(async () => {
    setErr('');
    try {
      if (user) { setRows((await api<{ bots: Row[] }>('/api/my/bots')).bots); return; }
      const found = await Promise.all(Object.keys(getTokens()).map(s => api<{ name: string; logo?: string }>(`/api/bots/${s}`).then(b => ({ slug: s, name: b.name, logo: b.logo })).catch(() => null)));
      setRows(found.filter(Boolean) as Row[]);
    } catch (e: any) { setErr(e.message); setRows([]); }
  }, [user]);
  useEffect(() => { if (!loading) load(); }, [loading, load]);
  useEffect(() => { const f = () => load(); addEventListener('makeai:claimed', f); return () => removeEventListener('makeai:claimed', f); }, [load]);
  useEffect(() => { setEdit(null); if (!loading && editSlug) api<BotForm>(`/api/bots/${editSlug}/manage`, { token: tok(editSlug) }).then(setEdit).catch(e => setErr(e.message)); }, [loading, user, editSlug]);

  async function del(slug: string) {
    try { await api(`/api/bots/${slug}`, { method: 'DELETE', token: tok(slug) }); setConfirm(''); setRows(r => r && r.filter(x => x.slug !== slug)); } catch (e: any) { setErr(e.message); }
  }
  if (loading || rows === null && !err && !editSlug) return <p className="mt-20 text-center text-slate-500">Loading…</p>;
  if (editSlug) return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight mb-4">Edit chatbot</h1>
      {edit ? <Builder edit={edit} key={edit.slug} /> : <p className="text-slate-500">{err || 'Loading…'}</p>}
      <Link to="/dashboard" className="block text-center text-sm text-slate-500 mt-4 hover:text-indigo-600">Cancel</Link>
    </div>
  );
  return (
    <div className="max-w-3xl lg:max-w-5xl mx-auto px-4 py-6 sm:py-8">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">My chatbots</h1>
        <div className="flex gap-2">
          {user && <button className="make-btn make-btn-ghost" onClick={() => signOutUser()}>Sign out</button>}
          <Link to="/create" className="make-btn make-btn-primary">New chatbot</Link>
        </div>
      </div>
      {!user && (rows?.length ?? 0) > 0 && (
        <div className="make-card p-4 mb-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <p className="text-sm flex-1"><b>Keep them safe.</b> Sign in to edit your chatbots from any device.</p>
          <GoogleButton label="Sign in with Google" className="sm:w-60" />
        </div>
      )}
      {err && <p className="text-sm text-rose-600 mb-3" role="alert">{err}</p>}
      {rows?.length === 0 && (
        <div className="make-card p-8 text-center">
          <h2 className="text-lg font-extrabold">Make your first chatbot</h2>
          <p className="text-sm text-slate-500 mt-1">No account needed. It takes about a minute.</p>
          <Link to="/create" className="make-btn make-btn-gradient mt-4">Start creating</Link>
          {!user && <div className="mt-6 max-w-xs mx-auto"><p className="text-xs text-slate-400 mb-2">Already made chatbots before?</p><GoogleButton label="Sign in with Google" /></div>}
        </div>
      )}
      <div className="grid gap-3 lg:grid-cols-2">
        {rows?.map(r => (
          <div key={r.slug} className="make-card p-3.5 flex flex-wrap items-center gap-3">
            <BotAvatar logo={r.logo} name={r.name} className="h-10 w-10" />
            <div className="min-w-0 flex-1 basis-40">
              <div className="font-bold truncate">{r.name}</div>
              <div className="font-mono text-xs text-slate-500 truncate">{location.host}/{r.slug}{r.chats !== undefined && ` · ${r.chats} ${r.chats === 1 ? 'chat' : 'chats'}`}</div>
              {r.needsKey && <Link to={`/dashboard?edit=${r.slug}`} className="text-xs font-semibold text-amber-600">Not answering yet: add your Gemini key</Link>}
            </div>
            {confirm === r.slug ? (
              <div className="flex gap-2 items-center text-sm"><span>Delete?</span>
                <button className="make-btn make-btn-secondary" onClick={() => setConfirm('')}>No</button>
                <button className="make-btn bg-rose-600 text-white hover:bg-rose-700" onClick={() => del(r.slug)}>Yes</button></div>
            ) : (
              <div className="flex gap-1">
                <Link to={`/${r.slug}`} className="make-btn make-btn-ghost px-2.5"><ExternalLink className="h-4 w-4" /><span className="sr-only">Open</span></Link>
                <button className="make-btn make-btn-ghost px-2.5" aria-label="Copy link" onClick={() => { navigator.clipboard?.writeText(`${location.origin}/${r.slug}`); setCopied(r.slug); }}>{copied === r.slug ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}</button>
                <button className="make-btn make-btn-ghost px-2.5" aria-label="Copy embed code" title="Copy embed code" onClick={() => { navigator.clipboard?.writeText(`<iframe src="${location.origin}/${r.slug}?embed=1" width="400" height="600" style="border:0;border-radius:16px"></iframe>`); setCopied('e' + r.slug); }}>{copied === 'e' + r.slug ? <Check className="h-4 w-4" /> : <Code2 className="h-4 w-4" />}</button>
                <Link to={`/dashboard?edit=${r.slug}`} className="make-btn make-btn-ghost px-2.5"><Pencil className="h-4 w-4" /><span className="sr-only">Edit</span></Link>
                <button className="make-btn make-btn-ghost px-2.5 text-rose-600" aria-label="Delete" onClick={() => setConfirm(r.slug)}><Trash2 className="h-4 w-4" /></button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
