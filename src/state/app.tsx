import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api, getToken, setToken } from '../lib/api';
import type { Meta, User } from '../lib/types';

interface AppState {
  user: User | null;
  meta: Meta | null;
  ready: boolean;
  unread: number;
  demoOtp: string | null;
  setDemoOtp: (c: string | null) => void;
  login: (email: string, password: string) => Promise<User>;
  register: (d: { name: string; email: string; phone?: string; password: string }) => Promise<User>;
  verify: (otp: string) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (u: User | null) => void;
  refreshUnread: () => Promise<void>;
}

const Ctx = createContext<AppState>(null as any);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [ready, setReady] = useState(false);
  const [unread, setUnread] = useState(0);
  const [demoOtp, setDemoOtp] = useState<string | null>(null);
  const userRef = useRef<User | null>(null);
  userRef.current = user;

  useEffect(() => {
    (async () => {
      try {
        const m = await api<Meta>('/meta');
        setMeta(m);
      } catch { /* server warming up */ }
      if (getToken()) {
        try {
          const { user } = await api<{ user: User }>('/me');
          setUser(user);
        } catch { setToken(null); }
      }
      setReady(true);
    })();
  }, []);

  const refreshUnread = useCallback(async () => {
    if (!userRef.current) { setUnread(0); return; }
    try {
      const { unread } = await api<{ unread: number }>('/notifications');
      setUnread(unread);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    refreshUnread();
    const t = setInterval(refreshUnread, 15000);
    return () => clearInterval(t);
  }, [user, refreshUnread]);

  const login = useCallback(async (email: string, password: string) => {
    const r = await api<{ token: string; user: User; demo_otp?: string }>('/auth/login', { method: 'POST', body: { email, password } });
    setToken(r.token); setUser(r.user); setDemoOtp(r.demo_otp || null);
    return r.user;
  }, []);

  const register = useCallback(async (d: { name: string; email: string; phone?: string; password: string }) => {
    const r = await api<{ token: string; user: User; demo_otp?: string }>('/auth/register', { method: 'POST', body: d });
    setToken(r.token); setUser(r.user); setDemoOtp(r.demo_otp || null);
    return r.user;
  }, []);

  const verify = useCallback(async (otp: string) => {
    const r = await api<{ user: User }>('/auth/verify', { method: 'POST', body: { otp } });
    setUser(r.user); setDemoOtp(null);
  }, []);

  const logout = useCallback(async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
    setToken(null); setUser(null); setUnread(0);
  }, []);

  return (
    <Ctx.Provider value={{ user, meta, ready, unread, demoOtp, setDemoOtp, login, register, verify, logout, setUser, refreshUnread }}>
      {children}
    </Ctx.Provider>
  );
}
