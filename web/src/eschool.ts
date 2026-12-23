// Sign-in handoff from the eSchool Library (https://dramin.web.app).
// The library shows this chatbot in an iframe and sends the student's Google ID token with postMessage,
// so the student does not sign in a second time. Outside an iframe nothing here runs.
import { useEffect, useState } from 'react';
import { Auth, GoogleAuthProvider, signInWithCredential } from 'firebase/auth';

const LIBRARY = 'https://dramin.web.app';
const inFrame = () => { try { return window.parent !== window; } catch { return true; } };

/** True while we wait (at most about 3 seconds) for the library's token, so the page can show "Signing you in…". */
export function useLibraryHandoff(auth: Auth): boolean {
  const active = inFrame();
  const [waiting, setWaiting] = useState(active);

  useEffect(() => {
    if (!active) return;
    let alive = true, signing = false;
    const stop = () => { if (alive) setWaiting(false); };
    const ask = () => { try { window.parent.postMessage({ type: 'eschool-auth-request' }, LIBRARY); } catch { /* library not reachable: normal sign-in stays */ } };

    async function onMessage(e: MessageEvent) {
      if (e.origin !== LIBRARY || e.source !== window.parent) return;          // only the library page that embeds us
      const d = e.data;
      if (!d || d.type !== 'eschool-auth' || typeof d.googleIdToken !== 'string' || !d.googleIdToken) return;
      if (signing) return;                                                     // it may arrive more than once
      const email = typeof d.email === 'string' ? d.email.toLowerCase() : '';  // only used to compare, never trusted as identity
      signing = true;
      try {
        await auth.authStateReady();                                           // wait until a saved session has been restored
        const current = auth.currentUser;
        if (current && email && (current.email || '').toLowerCase() === email) return;   // already the same student
        try { await signInWithCredential(auth, GoogleAuthProvider.credential(d.googleIdToken)); }
        catch {                                                                // expired or rejected token: normal Google button stays
          if (auth.currentUser) await auth.signOut().catch(() => {});          // never leave another student's chats on screen
        }
      } finally { signing = false; stop(); }
    }

    window.addEventListener('message', onMessage);
    ask();
    const retry = setTimeout(() => { if (!signing) ask(); }, 1500);
    const giveUp = setTimeout(() => { if (!signing) stop(); }, 3000);
    return () => { alive = false; window.removeEventListener('message', onMessage); clearTimeout(retry); clearTimeout(giveUp); };
  }, [auth, active]);

  return waiting;
}
