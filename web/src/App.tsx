import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Send } from 'lucide-react';
import { MakeLogo } from './MakeLogo';
import { ThemeToggle } from './theme';

const API = import.meta.env.VITE_API_URL ?? '';
const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

const glyph = (
  <g stroke="#fff" strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" fill="none">
    <path d="M148 180h176a28 28 0 0 1 28 28v94a28 28 0 0 1-28 28H236l-60 52v-52h-28a28 28 0 0 1-28-28v-94a28 28 0 0 1 28-28z" />
    <path d="M200 255h.01M256 255h.01M312 255h.01" />
  </g>
);

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="flex items-center justify-between px-4 sm:px-6 h-16">
        <a href="/"><MakeLogo product="AI" glyph={glyph} showText /></a>
        <ThemeToggle />
      </header>
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 pb-10">{children}</main>
    </div>
  );
}

function Builder() {
  const [name, setName] = useState(''); const [slug, setSlug] = useState(''); const [touched, setTouched] = useState(false);
  const [content, setContent] = useState(''); const [greeting, setGreeting] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(''); const [copied, setCopied] = useState(false);
  const finalSlug = touched ? slug : slugify(name);
  const url = `${location.origin}/${done}`;

  async function publish() {
    setErr(''); setBusy(true);
    try {
      const r = await fetch(`${API}/api/bots`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, slug: finalSlug, content, greeting }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Could not publish');
      try { const t = JSON.parse(localStorage.getItem('makeai_tokens') || '{}'); t[d.slug] = d.editToken; localStorage.setItem('makeai_tokens', JSON.stringify(t)); } catch {}
      setDone(d.slug);
    } catch (e: any) { setErr(e.message); }
    setBusy(false);
  }

  if (done) return (
    <div className="make-card p-6 mt-6 text-center">
      <h1 className="text-2xl font-extrabold tracking-tight">Your chatbot is live</h1>
      <p className="text-slate-500 dark:text-slate-400 mt-1">Share this link with anyone.</p>
      <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 h-10 font-mono text-sm">
        <span className="truncate flex-1 text-left">{url}</span>
        <button aria-label="Copy link" onClick={() => { navigator.clipboard?.writeText(url); setCopied(true); }}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        </button>
      </div>
      <div className="mt-4 flex gap-2 justify-center">
        <a className="make-btn make-btn-gradient" href={`/${done}`}>Open chatbot</a>
        <button className="make-btn make-btn-secondary" onClick={() => { setDone(''); setName(''); setContent(''); setTouched(false); }}>Create another</button>
      </div>
    </div>
  );

  return (
    <div className="mt-4">
      <h1 className="text-4xl font-extrabold tracking-tight">Make a chatbot from <span className="make-gradient-text">your content</span></h1>
      <p className="mt-2 text-slate-500 dark:text-slate-400">Name it, paste what it should know, and publish it to its own link.</p>
      <div className="make-card p-5 mt-6 space-y-4">
        <label className="block text-sm font-semibold">Chatbot name
          <input className="make-input mt-1.5" value={name} onChange={e => setName(e.target.value)} placeholder="Good" maxLength={60} />
        </label>
        <label className="block text-sm font-semibold">Link
          <div className="flex items-center mt-1.5 gap-2">
            <span className="text-sm text-slate-500 font-mono">{location.host}/</span>
            <input className="make-input font-mono" value={finalSlug} onChange={e => { setTouched(true); setSlug(slugify(e.target.value)); }} placeholder="good" />
          </div>
        </label>
        <label className="block text-sm font-semibold">What should it know?
          <textarea className="make-input mt-1.5 h-48 py-2.5 resize-y" value={content} onChange={e => setContent(e.target.value)} maxLength={20000}
            placeholder="Paste FAQs, product details, policies, notes. The chatbot answers only from this." />
          <span className="text-xs font-normal text-slate-500">{content.length.toLocaleString()} / 20,000 characters</span>
        </label>
        <label className="block text-sm font-semibold">Greeting <span className="font-normal text-slate-500">(optional)</span>
          <input className="make-input mt-1.5" value={greeting} onChange={e => setGreeting(e.target.value)} placeholder="Hi! Ask me anything." maxLength={200} />
        </label>
        {err && <p className="text-sm text-rose-600" role="alert">{err}</p>}
        <button className="make-btn make-btn-gradient w-full" disabled={busy || !name.trim() || finalSlug.length < 3 || content.trim().length < 20} onClick={publish}>
          {busy ? 'Publishing…' : 'Publish chatbot'}
        </button>
      </div>
    </div>
  );
}

type Msg = { role: 'user' | 'assistant'; content: string };

function Chat({ slug }: { slug: string }) {
  const [bot, setBot] = useState<{ name: string; greeting: string }>(); const [missing, setMissing] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]); const [text, setText] = useState(''); const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`${API}/api/bots/${slug}`).then(r => r.ok ? r.json() : Promise.reject())
      .then(b => { setBot(b); document.title = `${b.name} · MakeAI`; setMsgs([{ role: 'assistant', content: b.greeting }]); })
      .catch(() => setMissing(true));
  }, [slug]);
  useEffect(() => end.current?.scrollIntoView({ behavior: 'smooth' }), [msgs]);

  async function send() {
    const t = text.trim(); if (!t || busy) return;
    const next: Msg[] = [...msgs, { role: 'user', content: t }];
    setMsgs(next); setText(''); setBusy(true);
    let reply = 'Could not reach the server. Try again.';
    try {
      const r = await fetch(`${API}/api/chat/${slug}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: next.slice(1) }) });
      const d = await r.json(); reply = d.reply ?? d.error ?? reply;
    } catch {}
    setMsgs([...next, { role: 'assistant', content: reply }]); setBusy(false);
  }

  if (missing) return (
    <div className="make-card p-8 mt-6 text-center">
      <h1 className="text-xl font-extrabold">No chatbot at /{slug}</h1>
      <a className="make-btn make-btn-gradient mt-4" href="/">Make your own</a>
    </div>
  );
  if (!bot) return <p className="mt-10 text-center text-slate-500">Loading…</p>;
  return (
    <div className="make-card mt-2 flex flex-col h-[calc(100dvh-8rem)]">
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-bold">{bot.name}</div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {msgs.map((m, i) => (
          <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex'}>
            <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm ${m.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>{m.content}</div>
          </div>
        ))}
        {busy && <p className="text-sm text-slate-500">Thinking…</p>}
        <div ref={end} />
      </div>
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex gap-2">
        <input className="make-input" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} placeholder="Type a message" maxLength={1000} />
        <button className="make-btn make-btn-primary" aria-label="Send" onClick={send} disabled={busy || !text.trim()}><Send className="h-4 w-4" /></button>
      </div>
      <a href="/" className="text-center text-xs text-slate-500 pb-2 hover:text-indigo-600">Made with MakeAI</a>
    </div>
  );
}

export default function App() {
  const slug = decodeURIComponent(location.pathname.replace(/^\/+|\/+$/g, ''));
  return <Shell>{slug ? <Chat slug={slug} /> : <Builder />}</Shell>;
}
