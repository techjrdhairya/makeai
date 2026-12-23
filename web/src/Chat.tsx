import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Check, Menu, Paperclip, Pencil, Send, Trash2, X } from 'lucide-react';
import { BotAvatar, faviconFor } from './BotLogo';
import { authErrorText, botAuth, finishRedirect, signInGoogle } from './firebase';
import { GoogleIcon } from './GoogleButton';
import { driveToken, forgetDrive, readFromDrive, saveToDrive } from './drive';
import { extractFile } from './extract';
import { useLibraryHandoff } from './eschool';
import { api } from './api';
import { Link } from './router';
import { ThemeToggle } from './theme';

type FileRef = { name: string; driveId: string; text?: string };   // text stays in this tab only
type Msg = { role: 'user' | 'assistant'; content: string; error?: boolean; file?: { name: string; driveId: string } };
const MAX_UPLOAD = 20 * 1024 * 1024;
const TYPES = '.pdf,.docx,.txt,.md,.csv,.json,.html,.png,.jpg,.jpeg,.webp';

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
  const [bot, setBot] = useState<{ name: string; greeting: string; description?: string; logo?: string; typingText?: string; allowFiles?: boolean; needSignIn?: boolean; ready?: boolean } | null>(null);
  const [authReady, setAuthReady] = useState(false); const [left, setLeft] = useState<number | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'missing' | 'offline'>('loading');
  const [msgs, setMsgs] = useState<Msg[]>([]); const [text, setText] = useState(''); const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const auth = useMemo(() => botAuth(slug), [slug]);
  const [user, setUser] = useState<User | null>(null);
  const handoff = useLibraryHandoff(auth);                 // inside the eSchool Library iframe: wait briefly for its sign-in
  const [menu, setMenu] = useState(false); const [chats, setChats] = useState<{ id: string; title: string }[]>([]);
  const [pending, setPending] = useState<File | null>(null); const [note, setNote] = useState('');
  const [renaming, setRenaming] = useState<{ id: string; title: string } | null>(null);
  const chatId = useRef<string | undefined>(undefined);
  const files = useRef<FileRef[]>([]);                    // the last 3 files of the open chat
  const uid = useRef<string | undefined>(undefined);
  const base = `/api/bots/${encodeURIComponent(slug)}`;

  useEffect(() => {
    let alive = true; setState('loading');
    api<{ name: string; greeting: string; description?: string; logo?: string; typingText?: string; allowFiles?: boolean; needSignIn?: boolean; ready?: boolean }>(`/api/bots/${encodeURIComponent(slug)}`)
      .then(b => { if (!alive) return; setBot(b); setMsgs([{ role: 'assistant', content: String(b.greeting) }]); setState('ok'); })
      .catch(e => alive && setState(/Not found/.test(e.message) ? 'missing' : 'offline'));
    return () => { alive = false; };
  }, [slug]);

  // The published page is its own site: own tab title and own icon (restored when leaving)
  useEffect(() => {
    if (!bot) return;
    const links = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]'));
    const old = links.map(l => [l.href, l.type] as const), oldTitle = document.title;
    const fav = faviconFor(bot.logo, bot.name);
    links.forEach(l => { l.href = fav.href; l.type = fav.type; l.removeAttribute('sizes'); });
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]'); const oldDesc = meta?.content ?? null;
    if (bot.description) { if (!meta) { meta = document.createElement('meta'); meta.name = 'description'; document.head.appendChild(meta); } meta.content = bot.description; }
    document.title = bot.name;
    return () => { links.forEach((l, i) => { l.href = old[i][0]; l.type = old[i][1]; }); document.title = oldTitle; if (meta && bot.description) { if (oldDesc === null) meta.remove(); else meta.content = oldDesc; } };
  }, [bot]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, busy]);

  const greet = (): Msg[] => (bot ? [{ role: 'assistant', content: String(bot.greeting) }] : []);
  function newChat() { chatId.current = undefined; files.current = []; setMsgs(greet()); setPending(null); setNote(''); setMenu(false); }

  const loadChats = () => api<{ chats: { id: string; title: string }[]; left: number | null }>(`${base}/chats`, { auth })
    .then(d => { setChats(d.chats); setLeft(d.left); }).catch(e => setNote(e.message));

  useEffect(() => { finishRedirect(auth); return onAuthStateChanged(auth, u => { setUser(u); setAuthReady(true); }); }, [auth]);
  useEffect(() => {
    if (uid.current && uid.current !== user?.uid) { forgetDrive(); newChat(); setChats([]); setLeft(null); }   // never show one account's chat to another
    uid.current = user?.uid;
    if (user) loadChats();
  }, [user]);

  async function signIn() {
    setNote('');
    try { await signInGoogle(auth); } catch (e) { setNote(authErrorText(e)); }
  }

  async function openChat(id: string) {
    if (busy) return;
    setBusy(true); setNote('');
    try {
      const d = await api<{ messages: Msg[] }>(`${base}/chats/${id}`, { auth });
      chatId.current = id; setPending(null);
      files.current = d.messages.flatMap(m => (m.file ? [m.file] : [])).slice(-3);
      setMsgs([...greet(), ...d.messages]); setMenu(false);
    } catch (e: any) { setNote(e.message); }
    setBusy(false);
  }

  async function renameChat() {
    if (!renaming) return;
    const title = renaming.title.trim();
    if (!title) return setNote('Type a name for the chat.');
    try {
      const d = await api<{ title: string }>(`${base}/chats/${renaming.id}`, { method: 'PATCH', auth, body: { title } });
      setChats(cs => cs.map(c => (c.id === renaming.id ? { ...c, title: d.title } : c))); setRenaming(null); setNote('');
    } catch (e: any) { setNote(e.message); }
  }

  async function removeChat(id: string) {
    if (busy || !confirm('Delete this chat? Files stay in your Google Drive.')) return;
    try { await api(`${base}/chats/${id}`, { method: 'DELETE', auth }); if (id === chatId.current) newChat(); setMenu(true); loadChats(); }
    catch (e: any) { setNote(e.message); }
  }

  function pick(f?: File) {
    if (!f) return;
    if (f.size > MAX_UPLOAD) return setNote('Choose a file under 20 MB.');
    setNote(''); setPending(f);
  }

  async function send() {
    const typed = text.trim(), attach = pending;
    if ((!typed && !attach) || busy) return;
    const t = typed || 'Please explain this file.';
    const history = msgs.filter(m => !m.error).map(({ role, content }) => ({ role, content }));
    setBusy(true); setNote('');

    let added: FileRef | undefined;
    try {
      // 1. Files first. driveToken() may open a Google popup, so it runs right after the tap.
      if (attach || files.current.some(f => f.text === undefined)) {
        const token = await driveToken(auth);
        const kept: FileRef[] = [];
        for (const f of files.current) {                    // reopened chat: read its files back from Drive
          if (f.text !== undefined) { kept.push(f); continue; }
          const file = await readFromDrive(token, f.driveId, f.name);
          if (file) kept.push({ ...f, text: await extractFile(file, { slug, auth }) });
          else setNote(`${f.name} is no longer in your Drive.`);
        }
        files.current = kept;
        if (attach) {
          const content = await extractFile(attach, { slug, auth });        // read before saving, so unreadable files are not uploaded
          added = { name: attach.name, driveId: await saveToDrive(token, bot!.name, attach), text: content };
          files.current = [...files.current, added].slice(-3);
          setPending(null);
        }
      }
    } catch (e: any) { setNote(e.message || 'Could not read that file.'); setBusy(false); return; }   // message and file stay, to retry

    // 2. Ask the bot
    const file = added && { name: added.name, driveId: added.driveId };
    const next: Msg[] = [...msgs, { role: 'user', content: t, file }];
    setMsgs(next); setText('');
    try {
      const d = await api<{ reply: string; chatId?: string; left?: number | null }>(`/api/chat/${encodeURIComponent(slug)}`, { method: 'POST', auth, body: {
        messages: [...history, { role: 'user', content: t }].slice(1),
        chatId: chatId.current, file,
        files: user ? files.current.map(f => ({ name: f.name, text: f.text })) : [],
      } });
      chatId.current = d.chatId; if (d.left !== undefined) setLeft(d.left);
      setMsgs([...next, { role: 'assistant', content: String(d.reply) }]);
      if (user) { if (d.chatId) loadChats(); else setNote('This chat could not be saved.'); }
    } catch (e: any) { setMsgs([...next, { role: 'assistant', content: e.message || 'Something went wrong.', error: true }]); if (user) loadChats(); }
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
  const waiting = handoff && !user;
  const gate = !bot.ready ? 'This chatbot is not ready yet. Its owner needs to add a Gemini API key.' : bot.needSignIn && authReady && !user ? (waiting ? 'wait' : 'signin') : '';
  return (
    <div className={`fixed inset-0 bg-white dark:bg-slate-900 ${embed ? '' : 'sm:bg-slate-100 sm:dark:bg-slate-950 lg:p-5'}`}>
      <div className={`mx-auto h-full flex flex-col bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 ${embed ? 'max-w-none' : 'sm:max-w-2xl lg:max-w-3xl xl:max-w-4xl sm:border-x lg:border lg:rounded-2xl lg:shadow-xl overflow-hidden'}`}>
        <header className="shrink-0 flex items-center gap-3 px-4 sm:px-6 py-2.5 sm:py-3 [@media(max-height:520px)]:py-1 border-b border-slate-200 dark:border-slate-800" style={{ paddingTop: 'max(0.625rem, env(safe-area-inset-top))' }}>
          <BotAvatar logo={bot.logo} name={bot.name} className="h-10 w-10 sm:h-11 sm:w-11" />
          <div className="min-w-0 flex-1"><h1 className="font-bold sm:text-lg truncate leading-tight">{bot.name}</h1>{bot.description ? <p className="text-xs text-slate-500 line-clamp-2">{bot.description}</p> : <p className="text-xs text-emerald-600">Online</p>}</div>
          {!embed && <ThemeToggle />}
          {user
            ? <button type="button" className="make-btn make-btn-ghost shrink-0" aria-label="My chats" onClick={() => setMenu(!menu)}>{menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
            : waiting ? <span className="text-xs text-slate-500 shrink-0" role="status">Signing you in…</span>
            : <button type="button" className="make-btn make-btn-secondary shrink-0" onClick={signIn}><GoogleIcon />Sign in</button>}
        </header>
        {menu && user && (
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-2">
            <button type="button" className="make-btn make-btn-primary w-full" onClick={newChat} disabled={busy}>New chat</button>
            <p className="text-xs text-slate-500">Your last 10 chats are saved. Starting an 11th removes the oldest.</p>
            {chats.map(c => (
              <div key={c.id} className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700">
                {renaming?.id === c.id ? <>
                  <input autoFocus className="make-input !py-1.5 !text-base flex-1 min-w-0 m-1" value={renaming.title} maxLength={60} aria-label="Chat name"
                    onChange={e => setRenaming({ id: c.id, title: e.target.value })}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); renameChat(); } if (e.key === 'Escape') setRenaming(null); }} />
                  <button type="button" aria-label="Save name" className="p-2.5 text-emerald-600" onClick={renameChat}><Check className="h-4 w-4" /></button>
                  <button type="button" aria-label="Cancel" className="p-2.5 text-slate-400" onClick={() => { setRenaming(null); setNote(''); }}><X className="h-4 w-4" /></button>
                </> : <>
                <button type="button" className="flex-1 min-w-0 truncate text-left px-3 py-2.5 text-sm" onClick={() => openChat(c.id)}>{c.title}</button>
                <button type="button" aria-label="Rename chat" className="p-2.5 text-slate-400 hover:text-indigo-600" onClick={() => { setNote(''); setRenaming({ id: c.id, title: c.title }); }}><Pencil className="h-4 w-4" /></button>
                <button type="button" aria-label="Delete chat" className="p-2.5 text-slate-400 hover:text-rose-600" onClick={() => removeChat(c.id)}><Trash2 className="h-4 w-4" /></button>
                </>}
              </div>
            ))}
            {!chats.length && <p className="text-sm text-slate-500">No saved chats yet.</p>}
            {note && menu && <p className="text-xs text-rose-600" role="alert">{note}</p>}
            <div className="pt-3 text-xs text-slate-500 flex items-center justify-between gap-2">
              <span className="truncate">{user.email}</span>
              <button type="button" className="make-btn make-btn-secondary" onClick={() => auth.signOut()}>Sign out</button>
            </div>
          </div>
        )}
        {gate === 'signin' && <div className="flex-1 grid place-items-center p-6 text-center"><div className="max-w-xs"><p className="font-semibold">Sign in to chat</p><p className="text-sm text-slate-500 mt-1 mb-4">Sign in with Google to start. Your chats are saved for you.</p><button type="button" className="make-btn make-btn-primary w-full" onClick={signIn}><GoogleIcon />Sign in with Google</button>{note && <p className="text-xs text-rose-600 mt-2" role="alert">{note}</p>}</div></div>}
        {gate === 'wait' && <div className="flex-1 grid place-items-center p-6 text-center text-sm text-slate-500" role="status">Signing you in…</div>}
        {gate && gate !== 'signin' && gate !== 'wait' && <div className="flex-1 grid place-items-center p-6 text-center text-sm text-slate-500">{gate}</div>}
        <div className={gate || (menu && user) ? 'hidden' : 'flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 space-y-3 sm:space-y-4'}>
          {msgs.map((m, i) => (
            <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex'}>
              <div className={`max-w-[85%] sm:max-w-[75%] break-words rounded-2xl px-3.5 sm:px-4 py-2 sm:py-2.5 text-[15px] sm:text-base leading-relaxed ${m.role === 'user' ? 'bg-indigo-600 text-white rounded-br-md' : m.error ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300 rounded-bl-md' : 'bg-slate-100 dark:bg-slate-800 rounded-bl-md'}`}>{m.file && <a href={`https://drive.google.com/file/d/${m.file.driveId}/view`} target="_blank" rel="noopener" className="flex items-center gap-1.5 text-sm underline mb-1"><Paperclip className="h-3.5 w-3.5 shrink-0" />{m.file.name}</a>}<Rich text={m.content} /></div>
            </div>
          ))}
          {busy && <div className="flex"><div className="rounded-2xl rounded-bl-md px-3.5 py-2 text-[15px] bg-slate-100 dark:bg-slate-800 text-slate-500">{bot.typingText || 'Typing…'}</div></div>}
          <div ref={end} />
        </div>
        <div className={`shrink-0 px-3 sm:px-5 pt-2 sm:pt-3 border-t ${gate ? 'hidden' : ''} border-slate-200 dark:border-slate-800`} style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}>
          {note && !gate && <p className="text-xs text-rose-600 mb-1.5" role="alert">{note}</p>}
          {left !== null && <p className="text-xs text-slate-500 mb-1.5">{left === 0 ? 'No messages left today. Come back tomorrow.' : `${left} message${left === 1 ? '' : 's'} left today`}</p>}
          {pending && bot.allowFiles !== false && <div className="mb-1.5 flex items-center gap-2 text-xs text-slate-500"><Paperclip className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{pending.name} · will be saved to your Google Drive</span><button type="button" aria-label="Remove file" onClick={() => setPending(null)} disabled={busy}><X className="h-3.5 w-3.5" /></button></div>}
          <div className="flex gap-2">
            {bot.allowFiles !== false && (user
              ? <label className="make-btn make-btn-secondary shrink-0 cursor-pointer" aria-label="Attach a file"><Paperclip className="h-4 w-4" /><input type="file" className="sr-only" accept={TYPES} disabled={busy} onChange={e => { pick(e.target.files?.[0]); e.target.value = ''; }} /></label>
              : <button type="button" className="make-btn make-btn-secondary shrink-0" aria-label="Sign in to attach a file" onClick={() => setNote('Sign in with Google (top right) to upload files.')}><Paperclip className="h-4 w-4" /></button>)}
            <input className="make-input !text-base" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); send(); } }} placeholder="Type a message" maxLength={1000} enterKeyHint="send" />
            <button type="button" className="make-btn make-btn-primary shrink-0" aria-label="Send" onClick={send} disabled={busy || (!text.trim() && !pending)}><Send className="h-4 w-4" /></button>
          </div>
          {!embed && <p className="text-center text-[11px] text-slate-400 mt-1.5 [@media(max-height:520px)]:hidden">Made with <a href="/" target="_blank" rel="noopener" className="font-semibold hover:text-indigo-600">MakeAI</a></p>}
        </div>
      </div>
    </div>
  );
}
