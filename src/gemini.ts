import { Message } from "./types";
const API = "https://generativelanguage.googleapis.com/v1beta";

export const keyStore = {
  get: (uid: string) => localStorage.getItem("geminiKey:" + uid) ?? "",
  set: (uid: string, key: string) => localStorage.setItem("geminiKey:" + uid, key),
  clear: (uid: string) => { localStorage.removeItem("geminiKey:" + uid); localStorage.removeItem("geminiModel:" + uid); },
  model: (uid: string) => localStorage.getItem("geminiModel:" + uid) ?? "",
  setModel: (uid: string, m: string) => localStorage.setItem("geminiModel:" + uid, m),
};

async function call(key: string, path: string, body?: unknown, signal?: AbortSignal) {
  const res = await fetch(`${API}/${path}`, {
    method: body ? "POST" : "GET",
    headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error("Gemini: " + (data.error?.message ?? res.status));
  }
  return res;
}

// The list comes from the user's own key, so retired model names don't break the site.
export async function listModels(key: string): Promise<string[]> {
  const { models = [] } = await (await call(key, "models?pageSize=1000")).json();
  const names: string[] = models
    .filter((m: any) => m.supportedGenerationMethods?.includes("generateContent"))
    .map((m: any) => m.name.replace("models/", ""))
    .filter((n: string) => n.startsWith("gemini") && !/image|tts|audio|live|embed|robotics|computer/.test(n));
  if (!names.length) throw new Error("No Gemini chat models are available for this key.");
  const rank = (n: string) => (/flash/.test(n) && !/lite|preview|exp/.test(n) ? 1000 : 0) + (parseFloat(n.split("-")[1]) || 0);
  return names.sort((a, b) => rank(b) - rank(a));
}

async function model(uid: string) {
  const saved = keyStore.model(uid);
  if (saved) return saved;
  const [first] = await listModels(keyStore.get(uid));
  keyStore.setModel(uid, first);
  return first;
}

const textOf = (data: any): string =>
  (data.candidates?.[0]?.content?.parts ?? []).filter((p: any) => !p.thought).map((p: any) => p.text ?? "").join("");

const body = (system: string, messages: Message[], json = false) => ({
  systemInstruction: { parts: [{ text: system }] },
  contents: messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
  generationConfig: json ? { responseMimeType: "application/json" } : {},
});

export async function generateDraft(uid: string, need: string) {
  const system = "You design chatbots. Reply only with a JSON object: name (max 60 characters), emoji (one), category (one of Study, Business, Writing, Coding, Lifestyle, Other), description (one sentence), instructions (detailed system prompt with tone, scope and limits), greeting (first message), starters (array of 3 short questions a user might ask).";
  const res = await call(keyStore.get(uid), `models/${await model(uid)}:generateContent`, body(system, [{ role: "user", text: need }], true));
  try { return JSON.parse(textOf(await res.json())); }
  catch { throw new Error("Gemini's reply could not be read. Please try again."); }
}

// Streams the reply, calling onText with everything received so far.
export async function streamReply(uid: string, system: string, messages: Message[], onText: (t: string) => void, signal: AbortSignal) {
  const res = await call(keyStore.get(uid), `models/${await model(uid)}:streamGenerateContent?alt=sse`, body(system, messages), signal);
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "", full = "";
  for (;;) {
    const { value, done } = await reader.read();
    buffer += value ?? "";
    const lines = buffer.split("\n");
    buffer = done ? "" : lines.pop()!;
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      full += textOf(JSON.parse(line.slice(5)));
      onText(full);
    }
    if (done) break;
  }
  if (!full) throw new Error("Gemini returned no text. Try rephrasing.");
  return full;
}
