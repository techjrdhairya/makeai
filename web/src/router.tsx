import { useEffect, useState } from 'react';
const EVT = 'makeai:nav';
export function go(to: string) { history.pushState({}, '', to); window.dispatchEvent(new Event(EVT)); window.scrollTo(0, 0); }
export function useLocation() {
  const [loc, set] = useState(() => location.pathname + location.search);
  useEffect(() => { const f = () => set(location.pathname + location.search); addEventListener('popstate', f); addEventListener(EVT, f); return () => { removeEventListener('popstate', f); removeEventListener(EVT, f); }; }, []);
  return loc;
}
export function Link({ to, className, children }: { to: string; className?: string; children: React.ReactNode }) {
  return <a href={to} className={className} onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(to); }}>{children}</a>;
}
