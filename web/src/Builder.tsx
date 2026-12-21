import { useEffect, useState } from 'react';
import { Check, Copy, Upload } from 'lucide-react';
import { api, saveToken, slugify, getTokens, extractFile, expandZip } from './api';
import { Link, go } from './router';

export type BotForm = { slug: string; name: string; content: string; greeting: string };

export function Builder({ edit, initial }: { edit?: BotForm; initial?: Partial<BotForm> }) {
  const [name, setName] = useState(edit?.name ?? initial?.name ?? ''); const [slug, setSlug] = useState(''); const [touched, setTouched] = useState(false);
  const [content, setContent] = useState(edit?.content ?? initial?.content ?? ''); const [greeting, setGreeting] = useState(edit?.greeting ?? initial?.greeting ?? '');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState(''); const [copied, setCopied] = useState(false);
  const [free, setFree] = useState<boolean | null>(null);
  const [files, setFiles] = useState<{ id: number; name: string; status: 'reading' | 'done' | 'error'; msg?: string }[]>([]);
  async function addFiles(list: FileList | null) {
    const all: File[] = [];
    for (const f of Array.from(list ?? [])) {
      if (!/\.zip$/i.test(f.name)) { all.push(f); continue; }
      const zid = Math.random();
      setFiles(x => [...x, { id: zid, name: f.name, status: 'reading' }]);
      try { const inner = await expandZip(f); all.push(...inner); setFiles(x => x.map(y => y.id === zid ? { ...y, status: 'done', msg: `opened, ${inner.length} file${inner.length === 1 ? '' : 's'} found` } : y)); }
      catch (e: any) { setFiles(x => x.map(y => y.id === zid ? { ...y, status: 'error', msg: e.message } : y)); }
    }
    for (const f of all) {
      const id = Math.random();
      setFiles(x => [...x, { id, name: f.name, status: 'reading' }]);
      try {
        const text = await extractFile(f);
        setContent(c => ((c.trim() ? c.trim() + '\n\n' : '') + `[${f.name}]\n${text}`).slice(0, 50000));
        setFiles(x => x.map(y => y.id === id ? { ...y, status: 'done' } : y));
      } catch (e: any) { setFiles(x => x.map(y => y.id === id ? { ...y, status: 'error', msg: e.message } : y)); }
    }
  }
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
          <span className="text-xs sm:text-sm text-slate-500 font-mono shrink-0">{location.host}/</span>
          <input className="make-input font-mono min-w-0 flex-1" value={finalSlug} disabled={!!edit} onChange={e => { setTouched(true); setSlug(slugify(e.target.value)); }} placeholder="good" />
        </div>
        {!edit && finalSlug.length >= 3 && free !== null && <span className={`text-xs font-medium ${free ? 'text-emerald-600' : 'text-rose-600'}`}>{free ? 'Available' : 'Not available'}</span>}
      </label>
      <label className="block text-sm font-semibold">What should it know?
        <textarea className="make-input mt-1.5 h-44 py-2.5 resize-y" value={content} onChange={e => setContent(e.target.value)} maxLength={50000}
          placeholder="Type or paste FAQs, product details, policies, notes, or upload files below. The chatbot answers only from this." />
        <span className="text-xs font-normal text-slate-500">{content.length.toLocaleString()} / 50,000 characters{content.length >= 50000 && ' · Limit reached, extra text was cut off.'}</span>
      </label>
      <div>
        <label className="make-btn make-btn-secondary w-full cursor-pointer !border-dashed">
          <Upload className="h-4 w-4" /> Upload files (PDF, Word, text, images, ZIP)
          <input type="file" multiple className="sr-only" accept=".pdf,.docx,.txt,.md,.csv,.json,.html,.png,.jpg,.jpeg,.webp,.zip" onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />
        </label>
        {files.map(f => (
          <p key={f.id} className={`mt-1.5 text-xs flex gap-1.5 ${f.status === 'error' ? 'text-rose-600' : 'text-slate-500'}`}>
            <span>{f.status === 'reading' ? '⏳' : f.status === 'done' ? '✅' : '⚠️'}</span>
            <span className="truncate">{f.name} {f.status === 'reading' ? 'reading…' : f.status === 'done' ? (f.msg || 'added above. You can edit it.') : f.msg}</span>
          </p>
        ))}
      </div>
      <label className="block text-sm font-semibold">Greeting <span className="font-normal text-slate-500">(optional)</span>
        <input className="make-input mt-1.5" value={greeting} onChange={e => setGreeting(e.target.value)} placeholder="Hi! Ask me anything." maxLength={200} />
      </label>
      {err && <p className="text-sm text-rose-600" role="alert">{err}</p>}
      <button className="make-btn make-btn-gradient w-full" disabled={busy || files.some(f => f.status === 'reading') || !name.trim() || finalSlug.length < 3 || content.trim().length < 20 || (!edit && free === false)} onClick={submit}>
        {busy ? 'Saving…' : edit ? 'Save changes' : 'Publish chatbot'}
      </button>
    </div>
  );
}
