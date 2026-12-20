import { ChangeEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User } from "firebase/auth";
import { myBots, publicBots, removeBot, saveBot } from "../data";
import { templates } from "../templates";
import { Bot, CATEGORIES, clean } from "../types";
import { BotCard, Err, Filters, Private, matches, useAction, useTitle } from "../ui";

export function Templates() {
  useTitle("Templates");
  return <><h1>Templates</h1><p className="muted">Pick one and make it yours.</p>
    <div className="grid">{templates.map((t) => <BotCard key={t.name} bot={t}><Link className="btn" to="/create" state={t}>Use template</Link></BotCard>)}</div></>;
}

export function Explore() {
  useTitle("Explore");
  return <><h1>Explore public bots</h1><Private>{() => <Gallery />}</Private></>;
}
function Gallery() {
  const [bots, setBots] = useState<Bot[]>();
  const [q, setQ] = useState(""), [cat, setCat] = useState("All");
  const { error, run } = useAction();
  useEffect(() => { run(async () => setBots(await publicBots())); }, [run]);
  const shown = bots?.filter((b) => matches(b, q, cat));
  return <><Filters q={q} setQ={setQ} cat={cat} setCat={setCat} categories={CATEGORIES} /><Err text={error} />
    {!shown ? !error && <p className="muted">Loading...</p> : shown.length === 0 ? <p className="muted">No public bots found.</p> :
      <div className="grid">{shown.map((b) => <BotCard key={b.id} bot={b}><Link className="btn" to={"/bot/" + b.id}>Chat</Link></BotCard>)}</div>}</>;
}

export function Dashboard() {
  useTitle("My bots");
  return <Private>{(user) => <Mine user={user} />}</Private>;
}
function Mine({ user }: { user: User }) {
  const [bots, setBots] = useState<Bot[]>();
  const [q, setQ] = useState(""), [cat, setCat] = useState("All");
  const { busy, error, run } = useAction();
  const navigate = useNavigate();
  const load = async () => setBots(await myBots(user.uid));
  useEffect(() => { run(load); }, [user.uid]);

  const exportBot = (b: Bot) => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(clean(b), null, 2)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: b.name.replace(/[^\p{L}\p{N} _-]/gu, "") + ".json" }).click();
    URL.revokeObjectURL(url);
  };
  const importBot = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = "";
    if (file) run(async () => {
      let parsed; try { parsed = clean(JSON.parse(await file.text())); } catch { throw new Error("That file is not a valid bot export."); }
      if (!parsed.name || !parsed.instructions) throw new Error("That file is not a valid bot export.");
      navigate("/create", { state: { ...parsed, isPublic: false } });
    });
  };
  const shown = bots?.filter((b) => matches(b, q, cat));
  return <>
    <h1>My bots</h1>
    <div className="row"><Link className="btn" to="/create">New bot</Link>
      <label className="btn ghost" style={{ margin: 0 }}>Import<input type="file" accept=".json" hidden onChange={importBot} /></label></div>
    <Filters q={q} setQ={setQ} cat={cat} setCat={setCat} categories={CATEGORIES} /><Err text={error} />
    {!shown ? !error && <p className="muted">Loading...</p> : shown.length === 0 ? <p className="muted">Nothing here yet. Create a bot or use a template.</p> :
      <div className="grid">{shown.map((b) => <BotCard key={b.id} bot={b}>
        <Link className="btn" to={"/bot/" + b.id}>Chat</Link>
        <Link className="btn ghost" to={"/edit/" + b.id}>Edit</Link>
        <button className="btn ghost" disabled={busy} onClick={() => run(async () => { await saveBot(user.uid, { ...b, name: ("Copy of " + b.name), isPublic: false }); await load(); })}>Duplicate</button>
        <button className="btn ghost" onClick={() => exportBot(b)}>Export</button>
        <button className="btn danger" disabled={busy} onClick={() => confirm(`Delete ${b.name}?`) && run(async () => { await removeBot(user.uid, b.id); await load(); })}>Delete</button>
      </BotCard>)}</div>}
  </>;
}
