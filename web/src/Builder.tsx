import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { api, saveToken, slugify, getTokens } from './api';
import { Link, go } from './router';

export type BotForm = { slug: string; name: string; content: string; greeting: string };

export function Builder({ edit, initial }: { edit?: BotForm; initial?: Partial<BotForm> }) {
  const [name, setName] = useState(edit?.name ?? initial?.name ?? ''); const [slug, setSlug] = useState(''); const [touched, setTouched] = useState(false);
  const [content, setContent] = useState(edit?.content ?? initial?.content ?? ''); const [greeting, setGreeting] = useState(edit?.greeting ?? initial?.greeting ?? '');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState(''); const [copied, setCopied] = useState(false);
  const [free, setFree] = useState<boolean | null>(null);
  const finalSlug = edit ? edit.slug : touched ? slug : slugify(name);
  const url = `${location.origin}/${done}`;

  useEffect(() => {                                         // live "is this link free?" check
    if (edit) return; setFree(null);
    if (finalSlug.length < 3) return;
    const t = setTimeout(() => api<{ available: boolean }>(`/api/check-slug/${finalSlug}`).then(d => setFree(d.available)).catch(() => setFree(null)), 400);
    return () => clearTimeout(t);
  }, [finalSlug, edit]);

  async function submit() {
    setErr(''); setBusy(true);
    try {
      if (edit) { await api(`/api/bots/${edit.slug}`, { method: 'PUT', token: getTokens()[edit.slug], body: { name, content, greeting } }); go('/dashboard'); return; }
      const d = await api<{ slug: string; editToken: string }>('/api/bots', { method: 'POST', body: { name, slug: finalSlug, content, greeting } });
      saveToken(d.slug, d.editToken); setDone(d.slug);
    } catch (e: any) { setErr(e.message); }
    setBusy(false);
  }

  if (done) return (
    <div className="make-card p-6 text-center">
      <div className="mx-auto h-11 w-11 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 grid place-items-center"><Check className="h-6 w-6" /></div>
      <h2 className="text-2xl font-extrabold tracking-tight mt-3">Your chatbot is live</h2>
      <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 h-10 font-mono text-sm">
        <span className="truncate flex-1 text-left">{url}</span>
        <button aria-label="Copy link" onClick={() => { navigator.clipboard?.writeText(url); setCopied(true); }}>{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}</button>
      </div>
      <div className="mt-4 flex gap-2 justify-center flex-wrap">
        <Link to={`/${done}`} className="make-btn make-btn-gradient">Open chatbot</Link>
        <Link to="/dashboard" className="make-btn make-btn-secondary">My chatbots</Link>
      </div>
      <p className="text-xs text-slate-500 mt-4">Tip: sign in to edit or delete it from any device.</p>
    </div>
  );

  return (
    <div className="make-card p-5 space-y-4 text-left">
      <label className="block text-sm font-semibold">Chatbot name
        <input className="make-input mt-1.5" value={name} onChange={e => setName(e.target.value)} placeholder="Good" maxLength={60} />
      </label>
      <label className="block text-sm font-semibold">Link
        <div className="flex items-center mt-1.5 gap-2">
          <span className="text-sm text-slate-500 font-mono shrink-0">{location.host}/</span>
          <input className="make-input font-mono" value={finalSlug} disabled={!!edit} onChange={e => { setTouched(true); setSlug(slugify(e.target.value)); }} placeholder="good" />
        </div>
        {!edit && finalSlug.length >= 3 && free !== null && <span className={`text-xs font-medium ${free ? 'text-emerald-600' : 'text-rose-600'}`}>{free ? 'Available' : 'Not available'}</span>}
      </label>
      <label className="block text-sm font-semibold">What should it know?
        <textarea className="make-input mt-1.5 h-44 py-2.5 resize-y" value={content} onChange={e => setContent(e.target.value)} maxLength={20000}
          placeholder="Paste FAQs, product details, policies, notes. The chatbot answers only from this." />
        <span className="text-xs font-normal text-slate-500">{content.length.toLocaleString()} / 20,000 characters</span>
      </label>
      <label className="block text-sm font-semibold">Greeting <span className="font-normal text-slate-500">(optional)</span>
        <input className="make-input mt-1.5" value={greeting} onChange={e => setGreeting(e.target.value)} placeholder="Hi! Ask me anything." maxLength={200} />
      </label>
      {err && <p className="text-sm text-rose-600" role="alert">{err}</p>}
      <button className="make-btn make-btn-gradient w-full" disabled={busy || !name.trim() || finalSlug.length < 3 || content.trim().length < 20 || (!edit && free === false)} onClick={submit}>
        {busy ? 'Saving…' : edit ? 'Save changes' : 'Publish chatbot'}
      </button>
    </div>
  );
}
