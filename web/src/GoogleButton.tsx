import { useState } from 'react';
import { authErrorText, signInGoogle } from './firebase';

export const GoogleIcon = () => (
  <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3A12 12 0 1 1 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7A20 20 0 1 0 44 24c0-1.3-.1-2.7-.4-3.9z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8A12 12 0 0 1 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7A20 20 0 0 0 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A12 12 0 0 1 12.7 28l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.9z" />
  </svg>
);

export function GoogleButton({ label = 'Continue with Google', className = '' }: { label?: string; className?: string }) {
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  return (
    <div className={className}>
      <button type="button" disabled={busy} onClick={async () => { setErr(''); setBusy(true); try { await signInGoogle(); } catch (e) { setErr(authErrorText(e)); } setBusy(false); }}
        className="w-full h-11 inline-flex items-center justify-center gap-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold text-sm hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-60 transition-colors">
        <GoogleIcon />{busy ? 'Signing in…' : label}
      </button>
      {err && <p className="text-sm text-rose-600 mt-3" role="alert">{err}</p>}
    </div>
  );
}
