import { ReactNode, useCallback, useEffect, useState } from "react";
import { User } from "firebase/auth";
import { login, useUser } from "./auth";
import { Bot, BotDraft } from "./types";

// Runs async actions, tracking busy and error state.
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = useCallback(async (fn: () => Promise<unknown>) => {
    setBusy(true); setError("");
    try { await fn(); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }, []);
  return { busy, error, run };
}
export const useTitle = (title: string) => useEffect(() => { document.title = title ? `${title} - MakeAI` : "MakeAI - make your own AI bot"; }, [title]);
export const Err = ({ text }: { text: string }) => (text ? <p className="error" role="alert">{text}</p> : null);

export function SignInButton({ label = "Continue with Google" }) {
  const { busy, error, run } = useAction();
  return <><button className="btn" disabled={busy} onClick={() => run(login)}>{label}</button><Err text={error} /></>;
}
export function Private({ children }: { children: (user: User) => ReactNode }) {
  const user = useUser();
  if (user === undefined) return <p className="muted">Loading...</p>;
  if (!user) return <div className="center hero"><h2>Sign in to continue</h2><SignInButton /></div>;
  return <>{children(user)}</>;
}
export function BotCard({ bot, children }: { bot: BotDraft | Bot; children?: ReactNode }) {
  return (
    <article className="card">
      <span className="emoji" aria-hidden>{bot.emoji}</span>
      <h3>{bot.name}</h3>
      <span className="tag">{bot.category}</span>
      <p>{bot.description}</p>
      <div className="row">{children}</div>
    </article>
  );
}
export function Filters({ q, setQ, cat, setCat, categories }: { q: string; setQ: (v: string) => void; cat: string; setCat: (v: string) => void; categories: string[] }) {
  return (
    <div className="row">
      <input aria-label="Search bots" placeholder="Search bots" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="row">{["All", ...categories].map((c) => <button key={c} className={"btn" + (c === cat ? "" : " ghost")} onClick={() => setCat(c)}>{c}</button>)}</div>
    </div>
  );
}
export const matches = (b: BotDraft, q: string, cat: string) =>
  (cat === "All" || b.category === cat) && (b.name + " " + b.description).toLowerCase().includes(q.toLowerCase());
