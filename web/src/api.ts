import { auth } from './firebase';

export const API = ((import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || '') as string).replace(/\/+$/, '');

/** One safe fetch: always returns parsed JSON or throws an Error with a readable message (never a blank page). */
export async function api<T = any>(path: string, o: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (o.body) headers['Content-Type'] = 'application/json';
  if (o.token) headers['x-edit-token'] = o.token;
  try { const u = auth.currentUser; if (u) headers.Authorization = 'Bearer ' + (await u.getIdToken()); } catch {}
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

/** Get the text of a file: text files are read in the browser, PDFs / Word / images are sent to the server (not stored). */
export async function extractFile(file: File): Promise<string> {
  if (file.size > 10 * 1024 * 1024) throw new Error('Larger than 10 MB');
  if (/\.(txt|md|csv|json|html?)$/i.test(file.name) || file.type.startsWith('text/')) return (await file.text()).trim();
  let r: Response;
  try { r = await fetch(API + '/api/extract', { method: 'POST', headers: { 'Content-Type': file.type || 'application/octet-stream', 'x-filename': encodeURIComponent(file.name) }, body: file }); }
  catch { throw new Error('Cannot reach the server. Try again in a few seconds.'); }
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error(d?.error || `Upload failed (${r.status})`);
  return String(d?.text || '');
}

/** Open a .zip in the browser and return the supported files inside it (each is then read like a normal upload). */
import { unzip } from 'fflate';
const ZIP_OK = /\.(pdf|docx|txt|md|csv|json|html?|png|jpe?g|webp)$/i;
export async function expandZip(f: File): Promise<File[]> {
  if (f.size > 25 * 1024 * 1024) throw new Error('Zip is larger than 25 MB');
  const buf = new Uint8Array(await f.arrayBuffer());
  return new Promise<File[]>((resolve, reject) => {
    let total = 0;
    unzip(buf, { filter: e => ZIP_OK.test(e.name) && !/(^|\/)(__MACOSX|\.)/.test(e.name) && e.originalSize <= 10 * 1024 * 1024 && (total += e.originalSize) <= 60 * 1024 * 1024 }, (err, data) => {
      if (err) return reject(new Error('Could not open the zip file'));
      const files = Object.entries(data).slice(0, 30).map(([path, bytes]) => new File([bytes as unknown as BlobPart], path.split('/').pop() || path));
      files.length ? resolve(files) : reject(new Error('No supported files inside the zip'));
    });
  });
}
