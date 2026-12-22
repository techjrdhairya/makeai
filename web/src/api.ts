import type { Auth } from 'firebase/auth';
import { auth as siteAuth } from './firebase';

export const API = ((import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || '') as string).replace(/\/+$/, '');

/** One safe fetch: always returns parsed JSON or throws an Error with a readable message (never a blank page). */
export async function api<T = any>(path: string, o: { method?: string; body?: unknown; token?: string; auth?: Auth } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (o.body) headers['Content-Type'] = 'application/json';
  if (o.token) headers['x-edit-token'] = o.token;
  try { const u = (o.auth || siteAuth).currentUser; if (u) headers.Authorization = 'Bearer ' + (await u.getIdToken()); } catch {}
  let r: Response;
  try { r = await fetch(API + path, { method: o.method || 'GET', headers, body: o.body ? JSON.stringify(o.body) : undefined }); }
  catch { throw new Error('Cannot reach the server. It may be waking up. Try again in a few seconds.'); }
  let d: any = null;
  try { d = await r.json(); } catch {}
  if (!r.ok) throw new Error(d?.error || `Request failed (${r.status})`);
  if (d === null || typeof d !== 'object') throw new Error('The server sent an unexpected response. Check the API address.');
  return d as T;
}

// Free Render servers sleep when idle: wake it on open and keep it warm while a tab stays open
export function startKeepAlive() {
  const ping = () => fetch(API + '/api/health').catch(() => {});
  ping(); const id = setInterval(ping, 14 * 60_000);
  return () => clearInterval(id);
}

export const getTokens = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem('makeai_tokens') || '{}'); } catch { return {}; } };
export const saveToken = (slug: string, t: string) => { try { localStorage.setItem('makeai_tokens', JSON.stringify({ ...getTokens(), [slug]: t })); } catch {} };
export const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

export type BotFile = { id: string; name: string; chars: number; truncated?: boolean };
export const MAX_TYPED = 200_000;            // characters in the text box
export const MAX_FILE_TEXT = 5_000_000;      // characters of file text per chatbot
/** Send the text read from a file to the chatbot (in slices of 900,000 characters). It is stored out of sight, not in the text box. */
export async function uploadText(slug: string, name: string, text: string, token: string | undefined, onProgress?: (pct: number) => void): Promise<{ truncated: boolean }> {
  const STEP = 900_000; let id: string | undefined, truncated = false;
  for (let i = 0; i < text.length; i += STEP) {
    const d = await api<{ id: string; truncated: boolean }>(`/api/bots/${slug}/files`, { method: 'POST', token, body: { id, name, text: text.slice(i, i + STEP) } });
    id = d.id; truncated = truncated || d.truncated; onProgress?.(Math.min(100, Math.round((i + STEP) / text.length * 100)));
    if (d.truncated) break;
  }
  return { truncated };
}
