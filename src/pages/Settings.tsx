import { useEffect, useState } from "react";
import { User } from "firebase/auth";
import { myBots, removeBot } from "../data";
import { keyStore, listModels } from "../gemini";
import { Err, Private, useAction, useTitle } from "../ui";

export function Settings() {
  useTitle("Settings");
  return <div className="narrow"><h1>Settings</h1><Private>{(user) => <Panel user={user} />}</Private></div>;
}
function Panel({ user }: { user: User }) {
  const [input, setInput] = useState("");
  const [saved, setSaved] = useState(!!keyStore.get(user.uid));
  const [models, setModels] = useState<string[]>([]);
  const [model, setModel] = useState(keyStore.model(user.uid));
  const [done, setDone] = useState("");
  const { busy, error, run } = useAction();
  const choose = (m: string) => { setModel(m); keyStore.setModel(user.uid, m); };

  useEffect(() => { if (saved) run(async () => setModels(await listModels(keyStore.get(user.uid)))); }, [saved, user.uid, run]);

  return <>
    <p className="muted">Signed in as {user.email}</p>
    <div className="card">
      <h3>Gemini API key</h3>
      <p>Create one in <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a>. It is stored only in this browser. On the free tier Google may use your content to improve its products.</p>
      <label>{saved ? "Replace key" : "Paste key"}<input type="password" autoComplete="off" value={input} onChange={(e) => setInput(e.target.value)} /></label>
      <div className="row">
        <button className="btn" disabled={busy || !input.trim()} onClick={() => run(async () => {
          const list = await listModels(input.trim());
          keyStore.clear(user.uid); keyStore.set(user.uid, input.trim()); choose(list[0]); setModels(list); setSaved(true); setInput(""); setDone("Key saved.");
        })}>Save key</button>
        {saved && <button className="btn ghost" onClick={() => { keyStore.clear(user.uid); setSaved(false); setModels([]); setModel(""); setDone("Key removed."); }}>Remove key</button>}
      </div>
      {models.length > 0 && <label>Model<select value={model || models[0]} onChange={(e) => choose(e.target.value)}>{models.map((m) => <option key={m}>{m}</option>)}</select></label>}
      {done && <p className="notice">{done}</p>}
    </div>
    <div className="card" style={{ marginTop: 16 }}>
      <h3>Delete my bots</h3><p>Removes every bot you made and your chats with them. This cannot be undone.</p>
      <div><button className="btn danger" disabled={busy} onClick={() => confirm("Delete all your bots?") && run(async () => {
        for (const b of await myBots(user.uid)) await removeBot(user.uid, b.id);
        setDone("All your bots were deleted.");
      })}>Delete all</button></div>
    </div>
    <Err text={error} />
  </>;
}
