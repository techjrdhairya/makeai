export interface BotDraft {
  name: string; emoji: string; category: string; description: string;
  instructions: string; greeting: string; starters: string[]; knowledge: string; isPublic: boolean;
}
export interface Bot extends BotDraft { id: string; owner: string }
export interface Message { role: "user" | "model"; text: string }

export const CATEGORIES = ["Study", "Business", "Writing", "Coding", "Lifestyle", "Other"];
export const emptyDraft: BotDraft = { name: "", emoji: "🤖", category: "Other", description: "", instructions: "", greeting: "", starters: [], knowledge: "", isPublic: false };

// Fills gaps and trims to the limits enforced by firestore.rules.
export function clean(d: Partial<BotDraft>): BotDraft {
  const s = (v: unknown, max: number, fallback = "") => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : fallback);
  return {
    name: s(d.name, 80), emoji: s(d.emoji, 8, "🤖"),
    category: CATEGORIES.includes(d.category ?? "") ? d.category! : "Other",
    description: s(d.description, 200), instructions: s(d.instructions, 20000), greeting: s(d.greeting, 300),
    starters: (Array.isArray(d.starters) ? d.starters : []).filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim().slice(0, 120)).slice(0, 4),
    knowledge: s(d.knowledge, 100000), isPublic: d.isPublic === true,
  };
}
