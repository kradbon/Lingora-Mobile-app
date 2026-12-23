import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import { loginMobile, me, register as signUp, type Account } from '../api/auth';
import { clearOfflineSession, getOfflineSessionEmail } from '../offline';
import { credentials, prepareCredentials } from '../credentials';
import { OFFLINE_MODE } from '../config';
import { client } from '../api/client';

type AuthCtx = {
  user: Account | null;
  loading: boolean;
  unavailable: boolean;
  expired: boolean;
  localLogout: boolean;
  guestAccepted: boolean;
  continueAsGuest(): void;
  login(email: string, password: string): Promise<void>;
  register(name: string, email: string, password: string): Promise<void>;
  logout(): Promise<void>;
  refreshMe(): Promise<void>;
};
const Ctx = createContext<AuthCtx | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({children}) => {
  const [user, setUser] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [expired, setExpired] = useState(false);
  const [localLogout, setLocalLogout] = useState(false);
  const [guestAccepted, setGuestAccepted] = useState(false);
  const pending = useRef(false);

  async function exclusive(action: () => Promise<void>) {
    if (pending.current) throw Error('Session change in progress');
    pending.current = true;
    try { await action(); } finally { pending.current = false; }
  }

  async function logout() {
    await exclusive(async () => {
      let localOnly = false;
      if (OFFLINE_MODE) await clearOfflineSession();
      else {
        try { await client.post('/auth/logout'); }
        catch (err) { localOnly = !(isAxiosError(err) && err.response?.status === 401); }
        await credentials.clear();
      }
      setUser(null);
      setLocalLogout(localOnly);
      setUnavailable(false);
      setExpired(false);
    });
  }
  async function refreshMe() {
    if (pending.current) return;
    pending.current = true;
    if (!user && !guestAccepted) setLoading(true);
    try {
      await prepareCredentials();
      const session = OFFLINE_MODE ? await getOfflineSessionEmail() : await credentials.token();
      setUser(session ? await me() : null);
      setUnavailable(false);
      setExpired(false);
      setGuestAccepted(false);
    } catch (err) {
      if (!OFFLINE_MODE && isAxiosError(err) && err.response?.status === 401) {
        setUser(null);
        setGuestAccepted(false);
        try {
          await credentials.clear();
          setExpired(true);
          setUnavailable(false);
        } catch { setUnavailable(true); }
      } else setUnavailable(true);
    } finally { pending.current = false; setLoading(false); }
  }
  useEffect(() => { void refreshMe(); }, []);

  async function accept(session: Awaited<ReturnType<typeof loginMobile>>) {
    if (!OFFLINE_MODE) {
      if (!session.token) throw new Error('Missing token');
      await credentials.save(session.token);
    }
    setUser(session.user);
    setUnavailable(false);
    setLocalLogout(false);
    setExpired(false);
    setGuestAccepted(false);
  }
  const login = (email:string, password:string) => exclusive(async()=>accept(await loginMobile({email,password})));
  const register = (name:string,email:string,password:string) => exclusive(async()=>accept(await signUp({name,email,password})));
  const continueAsGuest = () => { setGuestAccepted(true); setExpired(false); };
  return <Ctx.Provider value={{user,loading,unavailable,expired,localLogout,guestAccepted,continueAsGuest,
    login,register,logout,refreshMe}}>{children}</Ctx.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth outside provider');
  return ctx;
};
