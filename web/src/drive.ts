// Chat attachments live in the signed-in user's own Google Drive.
// The "drive.file" permission only covers files this site created, never the rest of their Drive.
import { Auth, GoogleAuthProvider, reauthenticateWithPopup } from 'firebase/auth';

const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const cache = new Map<string, { token: string; until: number }>();   // memory only, never saved
export const forgetDrive = () => cache.clear();

/** Must be the first thing awaited after a tap, otherwise the browser blocks the Google popup. */
export async function driveToken(auth: Auth): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in to use files.');
  const hit = cache.get(user.uid);
  if (hit && hit.until > Date.now()) return hit.token;
  const p = new GoogleAuthProvider();
  p.addScope(SCOPE);
  p.setCustomParameters({ login_hint: user.email || '' });
  let token: string | undefined;
  try { token = GoogleAuthProvider.credentialFromResult(await reauthenticateWithPopup(user, p))?.accessToken; }
  catch (e: any) {
    throw new Error(e.code === 'auth/popup-blocked' ? 'Allow pop-ups for this site, then send again.'
      : e.code === 'auth/user-mismatch' ? 'Choose the same Google account you signed in with.'
      : 'Google Drive permission is needed to use files.');
  }
  if (!token) throw new Error('Google Drive permission is needed to use files.');
  cache.set(user.uid, { token, until: Date.now() + 50 * 60_000 });
  return token;
}

async function drive(token: string, url: string, init: RequestInit = {}) {
  const r = await fetch(url, { ...init, headers: { ...init.headers, Authorization: 'Bearer ' + token } });
  if (r.ok) return r;
  if (r.status === 401 || r.status === 403) {                        // expired, or the Drive box was left unticked
    forgetDrive();
    throw new Error('Google Drive did not allow this. Send again and allow Drive access. Also check that your Drive is not full.');
  }
  throw Object.assign(new Error(`Google Drive error (${r.status}).`), { status: r.status });
}

const FILES = 'https://www.googleapis.com/drive/v3/files';
const FOLDER = 'application/vnd.google-apps.folder';
const json = { 'Content-Type': 'application/json; charset=UTF-8' };

/** Saves the file in a "<bot name> uploads" folder and returns its Drive id. */
export async function saveToDrive(token: string, botName: string, file: File): Promise<string> {
  const name = `${botName} uploads`;
  const q = `name='${name.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}' and mimeType='${FOLDER}' and trashed=false`;
  const found = await (await drive(token, `${FILES}?q=${encodeURIComponent(q)}&fields=files(id)`)).json();
  const folder: string = found.files?.[0]?.id
    ?? (await (await drive(token, `${FILES}?fields=id`, { method: 'POST', headers: json, body: JSON.stringify({ name, mimeType: FOLDER }) })).json()).id;
  const start = await drive(token, 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id',
    { method: 'POST', headers: json, body: JSON.stringify({ name: file.name, parents: [folder] }) });
  const to = start.headers.get('location');
  if (!to) throw new Error('Google Drive did not start the upload.');
  return (await (await drive(token, to, { method: 'PUT', body: file })).json()).id;
}

/** Reads a file back (when a saved chat is reopened). Returns null if the user deleted it. */
export async function readFromDrive(token: string, id: string, name: string): Promise<File | null> {
  try {
    const meta = await (await drive(token, `${FILES}/${id}?fields=trashed`)).json();
    if (meta.trashed) return null;
    return new File([await (await drive(token, `${FILES}/${id}?alt=media`)).blob()], name);
  } catch (e: any) { if (e.status === 404) return null; throw e; }
}
