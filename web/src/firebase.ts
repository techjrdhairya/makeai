import { getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth, getRedirectResult, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signOut } from 'firebase/auth';
import cfg from './firebase-config.json';

const options = { apiKey: cfg.apiKey, authDomain: cfg.authDomain, projectId: cfg.projectId, appId: cfg.appId };
const app = initializeApp(options);
export const auth = getAuth(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

/** Each published chatbot keeps its own sign-in session, separate from MakeAI and from other chatbots. */
export function botAuth(slug: string): Auth {
  const name = 'bot-' + slug;
  return getAuth(getApps().find(a => a.name === name) || initializeApp(options, name));
}

/** Popup first (fast). If the browser blocks popups (common on phones), fall back to a full-page redirect. */
export async function signInGoogle(a: Auth = auth) {
  try { await signInWithPopup(a, provider); }
  catch (e: any) {
    if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/web-storage-unsupported'].includes(e.code)) { await signInWithRedirect(a, provider); return; }
    if (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request') return;   // user changed their mind
    throw e;
  }
}
export const finishRedirect = (a: Auth = auth) => getRedirectResult(a).catch(() => null);
export const signOutUser = () => signOut(auth);
export const authErrorText = (e: any) =>
  e?.code === 'auth/unauthorized-domain' ? 'This website is not allowed yet. In Firebase open Authentication > Settings > Authorized domains and add ' + location.hostname + '.'
  : e?.code === 'auth/operation-not-allowed' ? 'Google sign-in is switched off. In Firebase open Authentication > Sign-in method and enable Google.'
  : e?.message || 'Sign-in failed. Try again.';
