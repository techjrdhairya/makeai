import { useEffect, useState } from 'react';
import { Check, Copy, Trash2, Upload } from 'lucide-react';
import { api, saveToken, slugify, getTokens, uploadFile, expandZip, BotFile } from './api';
import { Link, go } from './router';

export type BotForm = { slug: string; name: string; content: string; greeting: string };

export function Builder({ edit, initial }: { edit?: BotForm; initial?: Partial<BotForm> }) {
  const [name, setName] = useState(edit?.name ?? initial?.name ?? ''); const [slug, setSlug] = useState(''); const [touched, setTouched] = useState(false);
  const [content, setContent] = useState(edit?.content ?? initial?.content ?? ''); const [greeting, setGreeting] = useState(edit?.greeting ?? initial?.greeting ?? '');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState(''); const [copied, setCopied] = useState(false);
  const [free, setFree] = useState<boolean | null>(null);
  type Q = { id: number; file: File; status: 'queued' | 'uploading' | 'done' | 'error'; pct: number; msg?: string };
  const [queue, setQueue] = useState<Q[]>([]);                       // files picked but not uploaded yet (new chatbot)
  const [zips, setZips] = useState<{ id: number; name: string; status: 'reading' | 'done' | 'error'; msg?: string }[]>([]);
  const [saved, setSaved] = useState<BotFile[]>([]);                  // files already on the server (editing)
  const [failed, setFailed] = useState<string[]>([]);
  const setQ = (id: number, p: Partial<Q>) => setQueue(x => x.map(y => y.id === id ? { ...y, ...p } : y));

  const loadSaved = (slug: string) => api<{ files: BotFile[] }>(`/api/bots/${slug}/files`, { token: getTokens()[slug] }).then(d => setSaved(d.files)).catch(() => {});
  useEffect(() => { if (edit) loadSaved(edit.slug); }, [edit?.slug]);
  useEffect(() => {                                                     // while the AI is still reading, keep checking
    if (!edit || !saved.some(f => f.status === 'processing' || f.status === 'uploading')) return;
    const t = setInterval(() => loadSaved(edit.slug), 4000); return () => clearInterval(t);
  }, [edit?.slug, saved]);

  /** Picking files only queues them (or, when editing, uploads them straight away). The text is never read in the browser. */
  async function addFiles(list: FileList | null) {
    const picked: File[] = [];
    for (const f of Array.from(list ?? [])) {
      if (!/\.zip$/i.test(f.name)) { picked.push(f); continue; }
      const zid = Math.random();
      setZips(x => [...x, { id: zid, name: f.name, status: 'reading' }]);
      try { const inner = await expandZip(f); picked.push(...inner); setZips(x => x.map(y => y.id === zid ? { ...y, status: 'done', msg: `opened, ${inner.length} file${inner.length === 1 ? '' : 's'} found` } : y)); }
      catch (e: any) { setZips(x => x.map(y => y.id === zid ? { ...y, status: 'error', msg: e.message } : y)); }
    }
    const items: Q[] = picked.map(file => ({ id: Math.random(), file, status: 'queued', pct: 0 }));
    setQueue(x => [...x, ...items]);
    if (edit) { await sendQueue(edit.slug, getTokens()[edit.slug], items); loadSaved(edit.slug); }
  }
  async function sendQueue(slug: string, token: string | undefined, items: Q[]) {
    const bad: string[] = [];
    for (const it of items) {
      setQ(it.id, { status: 'uploading', pct: 0 });
      try { await uploadFile(slug, it.file, token, pct => setQ(it.id, { pct })); setQ(it.id, { status: 'done', pct: 100 }); }
      catch (e: any) { setQ(it.id, { status: 'error', msg: e.message }); bad.push(`${it.file.name}: ${e.message}`); }
    }
    return bad;
  }
  async function removeSaved(id: string) {
    if (!edit) return;
    try { await api(`/api/bots/${edit.slug}/files/${id}`, { method: 'DELETE', token: getTokens()[edit.slug] }); setSaved(x => x.filter(y => y.id !== id)); } catch (e: any) { setErr(e.message); }
  }
  const uploading = queue.some(f => f.status === 'uploading') || zips.some(z => z.status === 'reading');
  const hasFiles = queue.some(f => f.status !== 'error') || saved.length > 0;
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
      saveToken(d.slug, d.editToken);
      setFailed(await sendQueue(d.slug, d.editToken, queue.filter(q => q.status === 'queued')));
      setDone(d.slug);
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
      {queue.some(q => q.status === 'done') && <p className="text-xs text-slate-500 mt-3">Your files are uploaded. The AI is reading them in the background, so answers from them appear in a few minutes (bigger files take longer).</p>}
      {failed.length > 0 && <div className="mt-3 text-xs text-rose-600 text-left" role="alert"><b>Not uploaded:</b>{failed.map(f => <p key={f}>{f}</p>)}<p className="text-slate-500">Open My chatbots, then Edit, to upload them again.</p></div>}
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
          placeholder="Type or paste FAQs, product details, policies, notes, or upload files below. The chatbot answers only from this and your files." />
        <span className="text-xs font-normal text-slate-500">{content.length.toLocaleString()} / 50,000 characters{content.length >= 50000 && ' · Limit reached, extra text was cut off.'}</span>
      </label>
      <div>
        <label className="make-btn make-btn-secondary w-full cursor-pointer !border-dashed">
          <Upload className="h-4 w-4" /> Upload files (PDF, Word, text, images, ZIP)
          <input type="file" multiple className="sr-only" accept=".pdf,.docx,.txt,.md,.csv,.json,.html,.png,.jpg,.jpeg,.webp,.zip" onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />
        </label>
        <p className="mt-1.5 text-xs text-slate-500">Up to 250 MB per file. Files are uploaded as they are and the AI reads them in the background.</p>
        {zips.map(z => (
          <p key={z.id} className={`mt-1.5 text-xs flex gap-1.5 ${z.status === 'error' ? 'text-rose-600' : 'text-slate-500'}`}>
            <span>{z.status === 'reading' ? '⏳' : z.status === 'done' ? '✅' : '⚠️'}</span><span className="truncate">{z.name} {z.status === 'reading' ? 'opening…' : z.msg}</span>
          </p>
        ))}
        {saved.map(f => (
          <p key={f.id} className={`mt-1.5 text-xs flex gap-1.5 items-center ${f.status === 'error' ? 'text-rose-600' : 'text-slate-500'}`}>
            <span>{f.status === 'processing' || f.status === 'uploading' ? '⏳' : f.status === 'done' ? '✅' : '⚠️'}</span>
            <span className="truncate flex-1">{f.name} {f.status === 'uploading' ? 'uploading…' : f.status === 'processing' ? 'the AI is reading it…' : f.status === 'done' ? (f.truncated ? 'ready (only the first part was kept, it is very large)' : 'ready') : f.error}</span>
            <button type="button" aria-label={`Remove ${f.name}`} title="Remove" onClick={() => removeSaved(f.id)}><Trash2 className="h-3.5 w-3.5" /></button>
          </p>
        ))}
        {queue.filter(f => !edit || f.status !== 'done').map(f => (
          <p key={f.id} className={`mt-1.5 text-xs flex gap-1.5 items-center ${f.status === 'error' ? 'text-rose-600' : 'text-slate-500'}`}>
            <span>{f.status === 'uploading' ? '⬆️' : f.status === 'done' ? '✅' : f.status === 'error' ? '⚠️' : '📄'}</span>
            <span className="truncate flex-1">{f.file.name} {f.status === 'queued' ? 'ready to upload when you publish' : f.status === 'uploading' ? `uploading ${f.pct}%` : f.status === 'done' ? 'uploaded' : f.msg}</span>
            {!edit && f.status !== 'uploading' && <button type="button" aria-label={`Remove ${f.file.name}`} title="Remove" onClick={() => setQueue(x => x.filter(y => y.id !== f.id))}><Trash2 className="h-3.5 w-3.5" /></button>}
          </p>
        ))}
      </div>
      <label className="block text-sm font-semibold">Greeting <span className="font-normal text-slate-500">(optional)</span>
        <input className="make-input mt-1.5" value={greeting} onChange={e => setGreeting(e.target.value)} placeholder="Hi! Ask me anything." maxLength={200} />
      </label>
      {err && <p className="text-sm text-rose-600" role="alert">{err}</p>}
      <button className="make-btn make-btn-gradient w-full" disabled={busy || uploading || !name.trim() || finalSlug.length < 3 || (content.trim().length < 20 && !hasFiles) || (!edit && free === false)} onClick={submit}>
        {busy ? (queue.some(f => f.status === 'uploading') ? 'Uploading files…' : 'Saving…') : edit ? 'Save changes' : 'Publish chatbot'}
      </button>
    </div>
  );
}
