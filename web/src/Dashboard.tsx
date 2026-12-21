import { useEffect, useState } from 'react';
import { Code2, Copy, ExternalLink, Pencil, Trash2, Check } from 'lucide-react';
import { api } from './api';
import { useAuth } from './auth';
import { signInGoogle } from './firebase';
import { Builder, BotForm } from './Builder';
import { Link, useLocation } from './router';

type Row = { slug: string; name: string; chats: number };

export function Dashboard() {
  const { user, loading } = useAuth(); const loc = useLocation();
  const [rows, setRows] = useState<Row[] | null>(null); const [err, setErr] = useState('');
  const [confirm, setConfirm] = useState(''); const [copied, setCopied] = useState(''); const [edit, setEdit] = useState<BotForm | null>(null);
  const editSlug = new URLSearchParams(loc.split('?')[1] || '').get('edit');

  const load = () => api<{ bots: Row[] }>('/api/my/bots').then(d => setRows(d.bots)).catch(e => setErr(e.message));
  useEffect(() => { if (user) load(); }, [user]);
  useEffect(() => { setEdit(null); if (user && editSlug) api<BotForm>(`/api/bots/${editSlug}/manage`).then(setEdit).catch(e => setErr(e.message)); }, [user, editSlug]);

  if (loading) return <p className="mt-20 text-center text-slate-500">Loading…</p>;
  if (!user) return (
    <div className="make-card max-w-md mx-auto mt-16 p-8 text-center">
      <h1 className="text-xl font-extrabold">Sign in to manage your chatbots</h1>
      <p className="text-sm text-slate-500 mt-2">Chatbots you made on this device will be added to your account automatically.</p>
      <button className="make-btn make-btn-gradient mt-5" onClick={() => signInGoogle().catch(e => setErr(e.message))}>Continue with Google</button>
      {err && <p className="text-sm text-rose-600 mt-3">{err}</p>}
    </div>
  );
  if (editSlug) return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-extrabold tracking-tight mb-4">Edit chatbot</h1>
      {edit ? <Builder edit={edit} key={edit.slug} /> : <p className="text-slate-500">{err || 'Loading…'}</p>}
      <Link to="/dashboard" className="block text-center text-sm text-slate-500 mt-4 hover:text-indigo-600">Cancel</Link>
    </div>
  );
  async function del(slug: string) {
    try { await api(`/api/bots/${slug}`, { method: 'DELETE' }); setConfirm(''); setRows(r => r && r.filter(x => x.slug !== slug)); } catch (e: any) { setErr(e.message); }
  }
  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-extrabold tracking-tight">My chatbots</h1>
        <Link to="/create" className="make-btn make-btn-primary">New chatbot</Link>
      </div>
      {err && <p className="text-sm text-rose-600 mb-3" role="alert">{err}</p>}
      {rows === null && !err && <p className="text-slate-500">Loading…</p>}
      {rows?.length === 0 && <div className="make-card p-8 text-center text-slate-500">No chatbots yet. <Link to="/create" className="text-indigo-600 font-semibold">Create your first one</Link>.</div>}
      <div className="space-y-3">
        {rows?.map(r => (
          <div key={r.slug} className="make-card p-4 flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="font-bold truncate">{r.name}</div>
              <div className="font-mono text-xs text-slate-500 truncate">{location.host}/{r.slug} · {r.chats} {r.chats === 1 ? 'chat' : 'chats'}</div>
            </div>
            {confirm === r.slug ? (
              <div className="flex gap-2 items-center text-sm"><span>Delete?</span>
                <button className="make-btn make-btn-secondary" onClick={() => setConfirm('')}>No</button>
                <button className="make-btn bg-rose-600 text-white hover:bg-rose-700" onClick={() => del(r.slug)}>Yes, delete</button></div>
            ) : (
              <div className="flex gap-1.5">
                <Link to={`/${r.slug}`} className="make-btn make-btn-ghost px-2.5" ><ExternalLink className="h-4 w-4" /><span className="sr-only">Open</span></Link>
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
