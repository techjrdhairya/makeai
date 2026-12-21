import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { api } from './api';
import { Link } from './router';
import { ThemeToggle } from './theme';

type Msg = { role: 'user' | 'assistant'; content: string; error?: boolean };

const faviconFor = (letter: string) => 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f46e5"/><stop offset="1" stop-color="#db2777"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><text x="32" y="45" font-size="34" font-weight="700" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif">${letter}</text></svg>`);

/** Tiny formatter: **bold** and "* item" bullets, so tutor answers read well. */
function Rich({ text }: { text: string }) {
  return <>{text.split('\n').map((line, i) => {
    if (!line.trim()) return <div key={i} className="h-2" />;
    const bullet = /^\s*[*-]\s+/.test(line);
    const parts = line.replace(/^\s*[*-]\s+/, '').split(/(\*\*[^*]+\*\*)/g).map((p, j) => p.startsWith('**') && p.endsWith('**') && p.length > 4 ? <strong key={j}>{p.slice(2, -2)}</strong> : p);
    return <div key={i} className={bullet ? 'pl-4 -indent-3' : ''}>{bullet && '• '}{parts}</div>;
  })}</>;
}

export function Chat({ slug, embed = false }: { slug: string; embed?: boolean }) {
  const [bot, setBot] = useState<{ name: string; greeting: string } | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'missing' | 'offline'>('loading');
  const [msgs, setMsgs] = useState<Msg[]>([]); const [text, setText] = useState(''); const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const letter = (bot?.name.trim()[0] || '?').toUpperCase().replace(/[<>&"']/g, '•');

  useEffect(() => {
    let alive = true; setState('loading');
    api<{ name: string; greeting: string }>(`/api/bots/${encodeURIComponent(slug)}`)
      .then(b => { if (!alive) return; setBot(b); setMsgs([{ role: 'assistant', content: String(b.greeting) }]); setState('ok'); })
      .catch(e => alive && setState(/Not found/.test(e.message) ? 'missing' : 'offline'));
    return () => { alive = false; };
  }, [slug]);

  // The published page is its own site: own tab title and own icon (restored when leaving)
  useEffect(() => {
    if (!bot) return;
    const links = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]'));
    const old = links.map(l => [l.href, l.type] as const), oldTitle = document.title;
    links.forEach(l => { l.href = faviconFor(letter); l.type = 'image/svg+xml'; l.removeAttribute('sizes'); });
    document.title = bot.name;
    return () => { links.forEach((l, i) => { l.href = old[i][0]; l.type = old[i][1]; }); document.title = oldTitle; };
  }, [bot, letter]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, busy]);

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

  if (state === 'loading') return <div className="min-h-dvh grid place-items-center text-slate-500">Loading…</div>;
  if (state !== 'ok' || !bot) return (
    <div className="min-h-dvh grid place-items-center p-4"><div className="make-card max-w-md w-full p-8 text-center">
      <h1 className="text-xl font-extrabold">{state === 'missing' ? 'This chatbot does not exist' : 'Cannot reach the server'}</h1>
      <p className="text-sm text-slate-500 mt-2">{state === 'missing' ? 'It may have been deleted, or the link is misspelled.' : 'It may be waking up. Try again in a few seconds.'}</p>
      <div className="mt-5 flex justify-center gap-2">
        {state === 'offline' && <button className="make-btn make-btn-secondary" onClick={() => location.reload()}>Try again</button>}
        <Link to="/" className="make-btn make-btn-gradient">Make your own</Link>
      </div></div></div>
  );
  return (
    <div className="h-dvh bg-slate-100 dark:bg-slate-950">
      <div className="mx-auto max-w-2xl h-full flex flex-col bg-white dark:bg-slate-900 sm:border-x border-slate-200 dark:border-slate-800">
        <header className="shrink-0 flex items-center gap-3 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800" style={{ paddingTop: 'max(0.625rem, env(safe-area-inset-top))' }}>
          <span className="h-10 w-10 rounded-full make-gradient grid place-items-center text-white font-extrabold shrink-0">{letter}</span>
          <div className="min-w-0 flex-1"><h1 className="font-bold truncate leading-tight">{bot.name}</h1><p className="text-xs text-emerald-600">Online</p></div>
          {!embed && <ThemeToggle />}
        </header>
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {msgs.map((m, i) => (
            <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex'}>
              <div className={`max-w-[85%] break-words rounded-2xl px-3.5 py-2 text-[15px] leading-relaxed ${m.role === 'user' ? 'bg-indigo-600 text-white rounded-br-md' : m.error ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300 rounded-bl-md' : 'bg-slate-100 dark:bg-slate-800 rounded-bl-md'}`}><Rich text={m.content} /></div>
            </div>
          ))}
          {busy && <div className="flex"><div className="rounded-2xl rounded-bl-md px-3.5 py-2 text-[15px] bg-slate-100 dark:bg-slate-800 text-slate-500">Typing…</div></div>}
          <div ref={end} />
        </div>
        <div className="shrink-0 px-3 pt-2 border-t border-slate-200 dark:border-slate-800" style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}>
          <div className="flex gap-2">
            <input className="make-input !text-base" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); send(); } }} placeholder="Type a message" maxLength={1000} enterKeyHint="send" />
            <button type="button" className="make-btn make-btn-primary shrink-0" aria-label="Send" onClick={send} disabled={busy || !text.trim()}><Send className="h-4 w-4" /></button>
          </div>
          <p className="text-center text-[11px] text-slate-400 mt-1.5">Made with <a href="/" target="_blank" rel="noopener" className="font-semibold hover:text-indigo-600">MakeAI</a></p>
        </div>
      </div>
    </div>
  );
}
