import { useEffect, useState } from 'react';
import { Check, Copy, Trash2, Upload } from 'lucide-react';
import { api, saveToken, slugify, getTokens, uploadText, BotFile, MAX_TYPED, MAX_FILE_TEXT } from './api';
import { extractFile } from './extract';
import { expandZip } from './zip';
import { Link, go } from './router';
import { LogoPicker } from './BotLogo';

export type BotForm = { slug: string; name: string; content: string; greeting: string; instructions?: string; description?: string; logo?: string; typingText?: string; allowFiles?: boolean; dailyLimit?: number; hasKey?: boolean; keyLast4?: string };

export function Builder({ edit, initial }: { edit?: BotForm; initial?: Partial<BotForm> }) {
  const [name, setName] = useState(edit?.name ?? initial?.name ?? ''); const [slug, setSlug] = useState(''); const [touched, setTouched] = useState(false);
  const [content, setContent] = useState(edit?.content ?? initial?.content ?? ''); const [greeting, setGreeting] = useState(edit?.greeting ?? initial?.greeting ?? '');
  const [description, setDescription] = useState(edit?.description ?? initial?.description ?? ''); const [logo, setLogo] = useState(edit?.logo ?? initial?.logo ?? '');
  const [typingText, setTypingText] = useState(edit?.typingText ?? initial?.typingText ?? ''); const [allowFiles, setAllowFiles] = useState(edit?.allowFiles ?? initial?.allowFiles ?? true);
  const [instructions, setInstructions] = useState(edit?.instructions ?? initial?.instructions ?? '');
  const [geminiKey, setGeminiKey] = useState('');
  const [unlimited, setUnlimited] = useState(edit ? !edit.dailyLimit : false); const [limit, setLimit] = useState(String(edit?.dailyLimit || 30));
  const dailyLimit = unlimited ? 0 : Math.max(1, Math.floor(Number(limit) || 0));
  const extractOpts = () => ({ key: geminiKey.trim() || undefined, slug: edit?.slug, token: edit ? getTokens()[edit.slug] : undefined });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState(''); const [copied, setCopied] = useState(false);
  const [free, setFree] = useState<boolean | null>(null);
  type F = { id: number; name: string; status: 'reading' | 'ready' | 'sending' | 'done' | 'error'; text?: string; msg?: string };
  const [files, setFiles] = useState<F[]>([]);                         // files picked in this form (their text is kept out of sight)
  const [saved, setSaved] = useState<BotFile[]>([]);                   // files already on an existing chatbot
  const [failed, setFailed] = useState<string[]>([]);
  const set = (id: number, p: Partial<F>) => setFiles(x => x.map(y => y.id === id ? { ...y, ...p } : y));
  const loadSaved = (slug: string) => api<{ files: BotFile[] }>(`/api/bots/${slug}/files`, { token: getTokens()[slug] }).then(d => setSaved(d.files)).catch(() => {});
  useEffect(() => { if (edit) loadSaved(edit.slug); }, [edit?.slug]);

  /** Files are read (in the browser) but the text is never put in the text box. Editing a chatbot sends it right away, creating one sends it on publish. */
  async function addFiles(list: FileList | null) {
    const all: File[] = [];
    for (const f of Array.from(list ?? [])) {
      if (!/\.zip$/i.test(f.name)) { all.push(f); continue; }
      const zid = Math.random(); setFiles(x => [...x, { id: zid, name: f.name, status: 'reading' }]);
      try { const inner = await expandZip(f); all.push(...inner); set(zid, { status: 'done', msg: `opened, ${inner.length} file${inner.length === 1 ? '' : 's'} found` }); }
      catch (e: any) { set(zid, { status: 'error', msg: e.message }); }
    }
    for (const f of all) {
      const id = Math.random(); setFiles(x => [...x, { id, name: f.name, status: 'reading' }]);
      try {
        const text = await extractFile(f, extractOpts());
        if (!text.trim()) throw new Error('No readable text found in that file.');
        if (edit) {
          set(id, { status: 'sending' });
          const r = await uploadText(edit.slug, f.name, text, getTokens()[edit.slug]);
          set(id, { status: 'done', msg: r.truncated ? 'added (only the first part fit, the chatbot is full)' : 'added' }); await loadSaved(edit.slug);
        } else set(id, { status: 'ready', text });
      } catch (e: any) { set(id, { status: 'error', msg: e.message }); }
    }
  }
  async function removeSaved(id: string) {
    if (!edit) return;
    try { await api(`/api/bots/${edit.slug}/files/${id}`, { method: 'DELETE', token: getTokens()[edit.slug] }); setSaved(x => x.filter(y => y.id !== id)); } catch (e: any) { setErr(e.message); }
  }
  const pendingChars = files.reduce((n, f) => n + (f.text?.length ?? 0), 0);
  const hasFiles = files.some(f => f.status === 'ready' || f.status === 'sending') || saved.length > 0;
  const working = files.some(f => f.status === 'reading' || f.status === 'sending');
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
      if (edit) { await api(`/api/bots/${edit.slug}`, { method: 'PUT', token: getTokens()[edit.slug], body: { name, content, greeting, instructions, description, logo, typingText, allowFiles, dailyLimit, geminiKey: geminiKey.trim() } }); go('/dashboard'); return; }
      const d = await api<{ slug: string; editToken: string }>('/api/bots', { method: 'POST', body: { name, slug: finalSlug, content, greeting, instructions, description, logo, typingText, allowFiles, dailyLimit, geminiKey: geminiKey.trim() } });
      saveToken(d.slug, d.editToken);
      const bad: string[] = [];
      for (const f of files.filter(f => f.status === 'ready')) {
        set(f.id, { status: 'sending' });
        try { await uploadText(d.slug, f.name, f.text!, d.editToken); set(f.id, { status: 'done', text: undefined }); }
        catch (e: any) { bad.push(`${f.name}: ${e.message}`); set(f.id, { status: 'error', msg: e.message }); }
      }
      setFailed(bad); setDone(d.slug);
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
      {failed.length > 0 && <div className="mt-3 text-xs text-rose-600 text-left" role="alert"><b>Not added:</b>{failed.map(f => <p key={f}>{f}</p>)}<p className="text-slate-500">Open My chatbots, then Edit, to add them again.</p></div>}
      <p className="text-xs text-slate-500 mt-4">Tip: sign in to edit or delete it from any device.</p>
    </div>
  );

  return (
    <div className="make-card p-5 space-y-4 text-left">
      <LogoPicker value={logo} onChange={setLogo} name={name} />
      <label className="block text-sm font-semibold">Chatbot title
        <input className="make-input mt-1.5" value={name} onChange={e => setName(e.target.value)} placeholder="Good" maxLength={60} />
      </label>
      <label className="block text-sm font-semibold">Link
        <div className="flex items-center mt-1.5 gap-2">
          <span className="text-xs sm:text-sm text-slate-500 font-mono shrink-0">{location.host}/</span>
          <input className="make-input font-mono min-w-0 flex-1" value={finalSlug} disabled={!!edit} onChange={e => { setTouched(true); setSlug(slugify(e.target.value)); }} placeholder="good" />
        </div>
        {!edit && finalSlug.length >= 3 && free !== null && <span className={`text-xs font-medium ${free ? 'text-emerald-600' : 'text-rose-600'}`}>{free ? 'Available' : 'Not available'}</span>}
      </label>
      <label className="block text-sm font-semibold">Chatbot description <span className="font-normal text-slate-500">(optional)</span>
        <textarea className="make-input mt-1.5 h-16 py-2.5 resize-y" value={description} onChange={e => setDescription(e.target.value)} maxLength={200}
          placeholder="One or two lines shown under the title, e.g. Ask me anything about Class 6 Social Science." />
        <span className="text-xs font-normal text-slate-500">{description.length} / 200</span>
      </label>
      <label className="block text-sm font-semibold">What should it know?
        <textarea className="make-input mt-1.5 h-44 py-2.5 resize-y" value={content} onChange={e => setContent(e.target.value)} maxLength={MAX_TYPED}
          placeholder="Type or paste FAQs, product details, policies, notes, or upload files below. The chatbot answers from this and your files." />
        <span className="text-xs font-normal text-slate-500">{content.length.toLocaleString()} / {MAX_TYPED.toLocaleString()} characters · files are added separately below</span>
      </label>
      <div>
        <label className="make-btn make-btn-secondary w-full cursor-pointer !border-dashed">
          <Upload className="h-4 w-4" /> Upload files (PDF, Word, text, images, ZIP)
          <input type="file" multiple className="sr-only" accept=".pdf,.docx,.txt,.md,.csv,.json,.html,.png,.jpg,.jpeg,.webp,.zip" onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />
        </label>
        <p className="text-xs text-slate-500 mt-1.5">Up to 250 MB per file or ZIP. Together the files can hold up to 5,000,000 characters of text. It is read for you and kept out of sight.</p>
        <div className="max-h-40 overflow-y-auto">
        {saved.map(f => (
          <p key={f.id} className="mt-1.5 text-xs flex gap-1.5 items-center text-slate-500">
            <span>✅</span><span className="truncate flex-1">{f.name} <span className="opacity-70">{f.chars.toLocaleString()} characters{f.truncated ? ', cut at the limit' : ''}</span></span>
            <button type="button" aria-label={`Remove ${f.name}`} title="Remove" onClick={() => removeSaved(f.id)}><Trash2 className="h-3.5 w-3.5" /></button>
          </p>
        ))}
        {files.filter(f => !(edit && f.status === 'done' && f.msg === 'added')).map(f => (
          <p key={f.id} className={`mt-1.5 text-xs flex gap-1.5 items-center ${f.status === 'error' ? 'text-rose-600' : 'text-slate-500'}`}>
            <span>{f.status === 'reading' || f.status === 'sending' ? '⏳' : f.status === 'error' ? '⚠️' : '✅'}</span>
            <span className="truncate flex-1">{f.name} {f.status === 'reading' ? 'reading…' : f.status === 'sending' ? 'adding…' : f.status === 'ready' ? <span className="opacity-70">ready, {f.text!.length.toLocaleString()} characters</span> : f.msg}</span>
            {f.status !== 'reading' && f.status !== 'sending' && <button type="button" aria-label={`Remove ${f.name}`} title="Remove" onClick={() => setFiles(x => x.filter(y => y.id !== f.id))}><Trash2 className="h-3.5 w-3.5" /></button>}
          </p>
        ))}
        </div>
      </div>
      <label className="block text-sm font-semibold">How should it behave? <span className="font-normal text-slate-500">(optional)</span>
        <textarea className="make-input mt-1.5 h-20 py-2.5 resize-y" value={instructions} onChange={e => setInstructions(e.target.value)} maxLength={600}
          placeholder="e.g. You are a friendly tutor for Class 6 students. Explain in simple words with examples." />
      </label>
      <label className="block text-sm font-semibold">Message while the bot is working <span className="font-normal text-slate-500">(optional)</span>
        <input className="make-input mt-1.5" value={typingText} onChange={e => setTypingText(e.target.value)} placeholder="Typing…" maxLength={60} />
        <span className="text-xs font-normal text-slate-500">Shown while the answer is on its way, e.g. “Checking the textbook…”</span>
      </label>
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-3">
        <label className="block text-sm font-semibold">Your Gemini API key {!edit?.hasKey && <span className="text-rose-600">*</span>}
          <input type="password" autoComplete="off" spellCheck={false} className="make-input mt-1.5 font-mono" value={geminiKey} onChange={e => setGeminiKey(e.target.value)}
            placeholder={edit?.hasKey ? `Saved, ends in ${edit.keyLast4}. Paste a new key to replace it` : 'AIza…'} />
          <span className="text-xs font-normal text-slate-500">Your chatbot answers using your own key, so every message counts on your Google quota, never ours. Get a free key at <a className="underline" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>. It is stored encrypted and never shown again.</span>
        </label>
        <div className="text-sm">
          <span className="font-semibold">Messages per visitor, per day</span>
          <div className="flex items-center gap-3 mt-1.5">
            <input type="number" inputMode="numeric" min={1} max={100000} className="make-input w-28" value={limit} disabled={unlimited} onChange={e => setLimit(e.target.value)} aria-label="Messages per visitor per day" />
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={unlimited} onChange={e => setUnlimited(e.target.checked)} />Unlimited</label>
          </div>
          <span className="text-xs text-slate-500 block mt-1">{unlimited ? 'Anyone can chat without signing in, with no limit. Heavy use can use up your Gemini quota.' : 'Visitors sign in with Google, and each account gets this many messages a day (resets at midnight India time). You, the owner, are not limited.'}</span>
        </div>
      </div>
      <label className="flex items-start gap-3 text-sm cursor-pointer">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-indigo-600" checked={allowFiles} onChange={e => setAllowFiles(e.target.checked)} />
        <span><span className="font-semibold">Let visitors attach files</span><br /><span className="text-xs text-slate-500">Signed-in visitors can send a file (PDF, Word, text, image) with their question. Turn this off to hide the attach button.</span></span>
      </label>
      <label className="block text-sm font-semibold">Greeting <span className="font-normal text-slate-500">(optional)</span>
        <input className="make-input mt-1.5" value={greeting} onChange={e => setGreeting(e.target.value)} placeholder="Hi! Ask me anything." maxLength={200} />
      </label>
      {err && <p className="text-sm text-rose-600" role="alert">{err}</p>}
      <button className="make-btn make-btn-gradient w-full" disabled={busy || working || pendingChars > MAX_FILE_TEXT || (!edit?.hasKey && geminiKey.trim().length < 20) || !name.trim() || finalSlug.length < 3 || (content.trim().length < 20 && !hasFiles) || (!edit && free === false)} onClick={submit}>
        {busy ? (files.some(f => f.status === 'sending') ? 'Adding files…' : 'Saving…') : edit ? 'Save changes' : 'Publish chatbot'}
      </button>
    </div>
  );
}
