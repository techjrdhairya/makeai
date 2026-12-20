// Shared Make theme: system / light / dark. Same behaviour on every Make site.
// 1) Put html/head-snippet.html's inline script in index.html (prevents a flash of light mode).
// 2) Wrap your app in <ThemeProvider>, drop <ThemeToggle /> in the header.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';

export type ThemeChoice = 'system' | 'light' | 'dark';
const KEY = 'make_theme';                    // same key on every Make site
const LIGHT_COLOR = '#4f46e5', DARK_COLOR = '#0b1020';

function readTheme(): ThemeChoice {
  try { const v = localStorage.getItem(KEY); if (v === 'light' || v === 'dark' || v === 'system') return v; } catch {}
  return 'system';
}
function applyTheme(c: ThemeChoice) {
  const dark = c === 'dark' || (c === 'system' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  const root = document.documentElement;
  root.classList.toggle('dark', dark);
  root.style.colorScheme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? DARK_COLOR : LIGHT_COLOR);
}

const Ctx = createContext<{ choice: ThemeChoice; setChoice: (c: ThemeChoice) => void }>({ choice: 'system', setChoice: () => {} });

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [choice, setState] = useState<ThemeChoice>(readTheme);
  const setChoice = useCallback((c: ThemeChoice) => {
    setState(c);
    try { localStorage.setItem(KEY, c); } catch {}
    applyTheme(c);
  }, []);
  useEffect(() => {
    applyTheme(choice);
    if (choice !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => applyTheme('system');
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, [choice]);
  const value = useMemo(() => ({ choice, setChoice }), [choice, setChoice]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};
export const useTheme = () => useContext(Ctx);

export const ThemeToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { choice, setChoice } = useTheme();
  const opts = [
    { v: 'system' as const, Icon: Monitor, label: 'System' },
    { v: 'light' as const, Icon: Sun, label: 'Light' },
    { v: 'dark' as const, Icon: Moon, label: 'Dark' },
  ];
  return (
    <div role="radiogroup" aria-label="Theme" className={`inline-flex items-center rounded-xl bg-slate-100 p-0.5 dark:bg-slate-800 ${className}`}>
      {opts.map(({ v, Icon, label }) => (
        <button key={v} type="button" role="radio" aria-checked={choice === v} aria-label={label} title={label}
          onClick={() => setChoice(v)}
          className={`h-8 w-8 inline-flex items-center justify-center rounded-lg transition-colors ${
            choice === v ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-700 dark:text-indigo-300'
                         : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'}`}>
          <Icon className="h-4 w-4" />
        </button>
      ))}
    </div>
  );
};
