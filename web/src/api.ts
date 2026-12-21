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

export const MAX_FILE = 250 * 1024 * 1024;
export const FILE_OK = /\.(pdf|docx|txt|md|csv|json|html?|png|jpe?g|webp)$/i;
export type BotFile = { id: string; name: string; size: number; status: 'uploading' | 'processing' | 'done' | 'error'; error?: string; truncated?: boolean };

/** Upload a file as-is (nothing is read in the browser). The server saves it and the AI reads it in the background. */
export async function uploadFile(slug: string, file: File, token: string | undefined, onProgress: (pct: number) => void): Promise<void> {
  if (file.size > MAX_FILE) throw new Error('Larger than 250 MB');
  if (!FILE_OK.test(file.name)) throw new Error('Unsupported file type');
  if (!file.size) throw new Error('The file is empty');
  let bearer = ''; try { const u = auth.currentUser; if (u) bearer = await u.getIdToken(); } catch {}
  await new Promise<void>((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('POST', `${API}/api/bots/${slug}/files`);
    x.setRequestHeader('Content-Type', 'application/octet-stream');   // never application/json, the server would try to parse it
    x.setRequestHeader('x-filename', encodeURIComponent(file.name));
    if (token) x.setRequestHeader('x-edit-token', token);
    if (bearer) x.setRequestHeader('Authorization', 'Bearer ' + bearer);
    x.upload.onprogress = e => e.lengthComputable && onProgress(Math.round(e.loaded / e.total * 100));
    x.onerror = () => reject(new Error('Cannot reach the server. Try again in a few seconds.'));
    x.onload = () => {
      if (x.status >= 200 && x.status < 300) return resolve();
      let m = ''; try { m = JSON.parse(x.responseText)?.error; } catch {}
      reject(new Error(m || `Upload failed (${x.status})`));
    };
    x.send(file);
  });
}

/** Open a .zip in the browser and return the supported files inside it (each is then read like a normal upload). */
import { unzip } from 'fflate';
const ZIP_OK = FILE_OK;
export async function expandZip(f: File): Promise<File[]> {
  if (f.size > MAX_FILE) throw new Error('Zip is larger than 250 MB');
  const buf = new Uint8Array(await f.arrayBuffer());
  return new Promise<File[]>((resolve, reject) => {
    let total = 0;
    unzip(buf, { filter: e => ZIP_OK.test(e.name) && !/(^|\/)(__MACOSX|\.)/.test(e.name) && e.originalSize <= MAX_FILE && (total += e.originalSize) <= 2 * MAX_FILE }, (err, data) => {
      if (err) return reject(new Error('Could not open the zip file'));
      const files = Object.entries(data).slice(0, 30).map(([path, bytes]) => new File([bytes as unknown as BlobPart], path.split('/').pop() || path));
      files.length ? resolve(files) : reject(new Error('No supported files inside the zip'));
    });
  });
}
