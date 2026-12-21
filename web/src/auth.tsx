import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, finishRedirect } from './firebase';
import { api, getTokens } from './api';

const Ctx = createContext<{ user: User | null; loading: boolean }>({ user: null, loading: true });
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { finishRedirect(); }, []);
  useEffect(() => onAuthStateChanged(auth, u => {
    setUser(u); setLoading(false);
    // Move chatbots made as a guest on this browser into the account
    if (u && Object.keys(getTokens()).length) api('/api/claim', { method: 'POST', body: { tokens: getTokens() } }).then(() => window.dispatchEvent(new Event('makeai:claimed'))).catch(() => {});
  }), []);
  return <Ctx.Provider value={{ user, loading }}>{children}</Ctx.Provider>;
}
