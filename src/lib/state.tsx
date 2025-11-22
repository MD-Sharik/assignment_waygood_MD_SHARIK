"use client";
import { createContext, useContext, useEffect, useMemo, useState } from 'react';

type SearchCacheEntry = { ts: number; results: any[] };
type AppState = {
  token: string | null;
  setToken: (t: string | null) => void;
  getCachedSearch: (key: string) => any[] | null;
  setCachedSearch: (key: string, results: any[]) => void;
};

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [token, setTokenState] = useState<string | null>(null);
  const [cache, setCache] = useState<Record<string, SearchCacheEntry>>({});

  useEffect(() => {
    const t = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null;
    if (t) setTokenState(t);
    const raw = typeof window !== 'undefined' ? localStorage.getItem('cc_search_cache') : null;
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        setCache(parsed || {});
      } catch {}
    }
  }, []);

  const setToken = (t: string | null) => {
    setTokenState(t);
    if (typeof window !== 'undefined') {
      if (t) localStorage.setItem('admin_token', t); else localStorage.removeItem('admin_token');
    }
  };

  const getCachedSearch = (key: string) => {
    const e = cache[key];
    if (!e) return null;
    const age = Date.now() - e.ts;
    if (age > 5 * 60 * 1000) return null;
    return e.results;
  };

  const setCachedSearch = (key: string, results: any[]) => {
    const next = { ...cache, [key]: { ts: Date.now(), results } };
    setCache(next);
    if (typeof window !== 'undefined') localStorage.setItem('cc_search_cache', JSON.stringify(next));
  };

  const value = useMemo<AppState>(() => ({ token, setToken, getCachedSearch, setCachedSearch }), [token, cache]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('AppProvider missing');
  return v;
}
