import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, query, serverTimestamp, setDoc, where } from "firebase/firestore";
import { db } from "./firebase";
import { Bot, BotDraft, Message, clean } from "./types";

const toBot = (id: string, d: any): Bot => ({ ...clean(d), id, owner: d.owner });
const byName = (a: Bot, b: Bot) => a.name.localeCompare(b.name);

export async function myBots(uid: string) {
  const s = await getDocs(query(collection(db, "bots"), where("owner", "==", uid)));
  return s.docs.map((d) => toBot(d.id, d.data())).sort(byName);
}
export async function publicBots() {
  const s = await getDocs(query(collection(db, "bots"), where("isPublic", "==", true), limit(60)));
  return s.docs.map((d) => toBot(d.id, d.data())).sort(byName);
}
export async function getBot(id: string) {
  const s = await getDoc(doc(db, "bots", id));
  if (!s.exists()) throw new Error("Bot not found.");
  return toBot(s.id, s.data());
}
export async function saveBot(uid: string, draft: BotDraft, id?: string) {
  const data = { ...clean(draft), owner: uid, updatedAt: serverTimestamp() };
  if (!id) return (await addDoc(collection(db, "bots"), data)).id;
  await setDoc(doc(db, "bots", id), data);
  return id;
}
const chatRef = (uid: string, botId: string) => doc(db, "users", uid, "chats", botId);
export async function loadChat(uid: string, botId: string): Promise<Message[]> {
  return (await getDoc(chatRef(uid, botId))).data()?.messages ?? [];
}
// Keeps the latest 40 messages, shortened so the document stays under Firestore's size limit.
export const saveChat = (uid: string, botId: string, messages: Message[]) =>
  setDoc(chatRef(uid, botId), { messages: messages.slice(-40).map((m) => ({ role: m.role, text: m.text.slice(0, 5000) })), updatedAt: serverTimestamp() });
export const clearChat = (uid: string, botId: string) => deleteDoc(chatRef(uid, botId));
export async function removeBot(uid: string, id: string) {
  await clearChat(uid, id);
  await deleteDoc(doc(db, "bots", id));
}
