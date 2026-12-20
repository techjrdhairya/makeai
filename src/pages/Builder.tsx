import { FormEvent, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { User } from "firebase/auth";
import { getBot, saveBot } from "../data";
import { readFile } from "../files";
import { generateDraft, keyStore } from "../gemini";
import { BotDraft, CATEGORIES, clean, emptyDraft } from "../types";
import { Err, Private, useAction, useTitle } from "../ui";

export function Builder() {
  const { id } = useParams();
  const { key } = useLocation();
  useTitle(id ? "Edit bot" : "Create bot");
  return <div className="narrow"><h1>{id ? "Edit bot" : "Create a bot"}</h1><Private>{(user) => <Form key={id ?? key} user={user} id={id} />}</Private></div>;
}

function Form({ user, id }: { user: User; id?: string }) {
  const preset = useLocation().state as BotDraft | null;
  const [d, setD] = useState<BotDraft>(preset ?? emptyDraft);
  const [need, setNeed] = useState("");
  const [ready, setReady] = useState(!id);
  const { busy, error, run } = useAction();
  const navigate = useNavigate();
  const set = <K extends keyof BotDraft>(k: K, v: BotDraft[K]) => setD((old) => ({ ...old, [k]: v }));

  useEffect(() => {
    if (id) run(async () => {
      const bot = await getBot(id);
      if (bot.owner !== user.uid) throw new Error("You can only edit your own bots.");
      setD(bot); setReady(true);
    });
  }, [id, user.uid, run]);

  const generate = () => run(async () => {
    const draft = clean(await generateDraft(user.uid, need));
    setD((old) => ({ ...draft, knowledge: old.knowledge, isPublic: old.isPublic }));
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      if (!clean(d).name || !clean(d).instructions) throw new Error("Name and instructions are required.");
      navigate("/bot/" + (await saveBot(user.uid, d, id)));
    });
  };
  if (!ready) return error ? <Err text={error} /> : <p className="muted">Loading...</p>;

  return <>
    {!id && <div className="card">
      <label>What should your bot do?<textarea rows={3} maxLength={2000} value={need} onChange={(e) => setNeed(e.target.value)} placeholder="A friendly maths tutor for class 10 that explains in Hinglish" /></label>
      {keyStore.get(user.uid) ? <button type="button" className="btn" disabled={busy || !need.trim()} onClick={generate}>{busy ? "Working..." : "Generate with AI"}</button>
        : <p className="notice"><Link to="/settings">Add your Gemini key</Link> to generate with AI. You can still fill the form yourself.</p>}
    </div>}
    <Err text={error} />
    <form onSubmit={submit}>
      <div className="row">
        <label style={{ width: 90 }}>Icon<input value={d.emoji} maxLength={8} onChange={(e) => set("emoji", e.target.value)} /></label>
        <label style={{ flex: 1 }}>Name<input required maxLength={80} value={d.name} onChange={(e) => set("name", e.target.value)} /></label>
      </div>
      <label>Category<select value={d.category} onChange={(e) => set("category", e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
      <label>Short description<input maxLength={200} value={d.description} onChange={(e) => set("description", e.target.value)} /></label>
      <label>Instructions<textarea required rows={8} maxLength={20000} value={d.instructions} onChange={(e) => set("instructions", e.target.value)} /></label>
      <label>First message<input maxLength={300} value={d.greeting} onChange={(e) => set("greeting", e.target.value)} /></label>
      <label>Suggested questions (one per line, up to 4)<textarea rows={4} value={d.starters.join("\n")} onChange={(e) => set("starters", e.target.value.split("\n").slice(0, 4))} /></label>
      <label>Knowledge<textarea rows={6} maxLength={100000} value={d.knowledge} onChange={(e) => set("knowledge", e.target.value)} placeholder="Paste FAQs, notes or product details" /><span className="muted">{d.knowledge.length.toLocaleString()} / 100,000</span></label>
      <label>Add a file (PDF, TXT, MD, CSV)<input type="file" accept=".pdf,.txt,.md,.csv" onChange={(e) => {
        const file = e.target.files?.[0]; e.target.value = "";
        if (file) run(async () => {
          const added = await readFile(file);
          const joined = (d.knowledge + "\n\n" + added).trim();
          if (joined.length > 100000) throw new Error("That would pass the 100,000 character limit.");
          set("knowledge", joined);
        });
      }} /></label>
      <label className="check"><input type="checkbox" checked={d.isPublic} onChange={(e) => set("isPublic", e.target.checked)} />Public: show on Explore. Signed-in users can use it and read its instructions and knowledge.</label>
      <div className="row"><button className="btn" disabled={busy}>Save bot</button><Link className="btn ghost" to="/dashboard">Cancel</Link></div>
      <Err text={error} />
    </form>
  </>;
}
