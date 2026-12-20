import { FormEvent, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { User } from "firebase/auth";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { clearChat, getBot, loadChat, saveChat } from "../data";
import { keyStore, streamReply } from "../gemini";
import { Bot, Message } from "../types";
import { Err, Private, useAction, useTitle } from "../ui";

export function Chat() {
  const { id } = useParams();
  return <div className="narrow"><Private>{(user) => <Room key={id} user={user} id={id!} />}</Private></div>;
}

// Images are dropped so a shared bot can't make the browser call outside addresses.
const Md = ({ text }: { text: string }) => <Markdown remarkPlugins={[remarkGfm]} disallowedElements={["img"]} components={{ a: (p) => <a href={p.href} target="_blank" rel="noopener noreferrer">{p.children}</a> }}>{text}</Markdown>;

function Room({ user, id }: { user: User; id: string }) {
  const [bot, setBot] = useState<Bot>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [partial, setPartial] = useState("");
  const [copied, setCopied] = useState(false);
  const abort = useRef<AbortController>(null);
  const end = useRef<HTMLDivElement>(null);
  const { busy, error, run } = useAction();
  useTitle(bot?.name ?? "Chat");

  useEffect(() => {
    run(async () => { setBot(await getBot(id)); setMessages(await loadChat(user.uid, id)); });
    return () => abort.current?.abort();
  }, [id, user.uid, run]);
  useEffect(() => { if (messages.length || partial) end.current?.scrollIntoView({ block: "nearest" }); }, [messages, partial]);

  if (!bot) return error ? <Err text={error} /> : <p className="muted">Loading...</p>;
  const hasKey = !!keyStore.get(user.uid);

  const send = (value: string) => {
    const content = value.trim();
    if (!content || busy || !hasKey) return;
    const history: Message[] = [...messages, { role: "user", text: content }];
    setMessages(history); setText("");
    run(async () => {
      const controller = (abort.current = new AbortController());
      let received = "";
      const system = bot.instructions + (bot.knowledge ? "\n\nReference knowledge:\n" + bot.knowledge : "");
      try {
        // Gemini needs the history to start with a user turn.
        const recent = history.slice(-21);
        if (recent[0].role === "model") recent.shift();
        await streamReply(user.uid, system, recent, (t) => { received = t; setPartial(t); }, controller.signal);
      } catch (e) {
        if (!controller.signal.aborted) { setMessages(messages); setText(content); setPartial(""); throw e; }
      }
      const next: Message[] = received ? [...history, { role: "model", text: received }] : messages;
      setMessages(next); setPartial("");
      if (received) await saveChat(user.uid, id, next);
    });
  };
  const submit = (e: FormEvent) => { e.preventDefault(); send(text); };

  return <>
    <h2>{bot.emoji} {bot.name}</h2>
    <p className="muted">{bot.description}</p>
    <div className="row">
      {bot.owner === user.uid && <Link className="btn ghost" to={"/edit/" + id}>Edit</Link>}
      {bot.isPublic && <button className="btn ghost" onClick={() => run(async () => { await navigator.clipboard.writeText(location.href); setCopied(true); })}>{copied ? "Link copied" : "Share"}</button>}
      <button className="btn ghost" disabled={busy || !messages.length} onClick={() => run(async () => { await clearChat(user.uid, id); setMessages([]); })}>Clear chat</button>
    </div>
    {!hasKey && <p className="notice"><Link to="/settings">Add your Gemini API key</Link> to start chatting.</p>}
    <div className="chat" aria-live="polite">
      {bot.greeting && <div className="msg model"><Md text={bot.greeting} /></div>}
      {messages.map((m, i) => <div key={i} className={"msg " + m.role}>{m.role === "user" ? m.text : <Md text={m.text} />}</div>)}
      {busy && messages.at(-1)?.role === "user" && <div className="msg model">{partial ? <Md text={partial} /> : "Thinking..."}</div>}
      <div ref={end} />
    </div>
    <Err text={error} />
    {!messages.length && <div className="row">{bot.starters.map((s) => <button key={s} className="btn ghost" disabled={!hasKey} onClick={() => send(s)}>{s}</button>)}</div>}
    <form className="composer" onSubmit={submit}>
      <textarea rows={2} aria-label="Message" placeholder="Type a message" maxLength={4000} value={text} onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text); } }} />
      {busy && messages.at(-1)?.role === "user" ? <button type="button" className="btn" onClick={() => abort.current?.abort()}>Stop</button>
        : <button className="btn" disabled={busy || !hasKey || !text.trim()}>Send</button>}
    </form>
  </>;
}
