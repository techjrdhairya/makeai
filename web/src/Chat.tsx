import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { api } from './api';
import { Link } from './router';

type Msg = { role: 'user' | 'assistant'; content: string; error?: boolean };

export function Chat({ slug, embed = false }: { slug: string; embed?: boolean }) {
  const [bot, setBot] = useState<{ name: string; greeting: string } | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'missing' | 'offline'>('loading');
  const [msgs, setMsgs] = useState<Msg[]>([]); const [text, setText] = useState(''); const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true; setState('loading');
    api<{ name: string; greeting: string }>(`/api/bots/${encodeURIComponent(slug)}`)
      .then(b => { if (!alive) return; setBot(b); setMsgs([{ role: 'assistant', content: String(b.greeting) }]); setState('ok'); document.title = `${b.name} · MakeAI`; })
      .catch(e => alive && setState(/Not found/.test(e.message) ? 'missing' : 'offline'));
    return () => { alive = false; };
  }, [slug]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, busy]);   // braces: effect must return nothing

  async function send() {
    const t = text.trim(); if (!t || busy) return;
    const history = msgs.filter(m => !m.error);
    const next: Msg[] = [...msgs, { role: 'user', content: t }];
    setMsgs(next); setText(''); setBusy(true);
    try {
      const d = await api<{ reply: string }>(`/api/chat/${encodeURIComponent(slug)}`, { method: 'POST', body: { messages: [...history, { role: 'user', content: t }].slice(1) } });
      setMsgs([...next, { role: 'assistant', content: String(d.reply) }]);
    } catch (e: any) { setMsgs([...next, { role: 'assistant', content: e.message || 'Something went wrong.', error: true }]); }
    setBusy(false);
  }

  if (state === 'loading') return <p className="mt-20 text-center text-slate-500">Loading…</p>;
  if (state !== 'ok' || !bot) return (
    <div className="make-card max-w-md mx-auto mt-16 p-8 text-center">
      <h1 className="text-xl font-extrabold">{state === 'missing' ? `No chatbot at /${slug}` : 'Cannot reach the server'}</h1>
      <p className="text-sm text-slate-500 mt-2">{state === 'missing' ? 'It may have been deleted, or the link is misspelled.' : 'It may be waking up. Try again in a few seconds.'}</p>
      <div className="mt-5 flex justify-center gap-2">
        {state === 'offline' && <button className="make-btn make-btn-secondary" onClick={() => location.reload()}>Try again</button>}
        <Link to="/" className="make-btn make-btn-gradient">Make your own</Link>
      </div>
    </div>
  );
  return (
    <div className="max-w-2xl mx-auto px-3 sm:px-4 py-3">
      <div className={`make-card flex flex-col ${embed ? 'h-[calc(100dvh-1.5rem)]' : 'h-[calc(100dvh-7.5rem)]'}`}>
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
          <span className="h-8 w-8 rounded-xl make-gradient grid place-items-center text-white text-sm font-extrabold">{bot.name.slice(0, 1).toUpperCase()}</span>
          <span className="font-bold truncate">{bot.name}</span>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {msgs.map((m, i) => (
            <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex'}>
              <div className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm ${m.role === 'user' ? 'bg-indigo-600 text-white' : m.error ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' : 'bg-slate-100 dark:bg-slate-800'}`}>{m.content}</div>
            </div>
          ))}
          {busy && <div className="flex"><div className="rounded-2xl px-3.5 py-2 text-sm bg-slate-100 dark:bg-slate-800 text-slate-500">Typing…</div></div>}
          <div ref={end} />
        </div>
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex gap-2">
          <input className="make-input" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); send(); } }} placeholder="Type a message" maxLength={1000} enterKeyHint="send" />
          <button type="button" className="make-btn make-btn-primary shrink-0" aria-label="Send" onClick={send} disabled={busy || !text.trim()}><Send className="h-4 w-4" /></button>
        </div>
      </div>
      <p className="text-center text-xs text-slate-500 mt-2">Made with <Link to="/" className="font-semibold hover:text-indigo-600">MakeAI</Link></p>
    </div>
  );
}
