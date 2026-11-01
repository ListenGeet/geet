'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@clerk/nextjs';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Profile } from './types';
import { api } from './format';
import { syncOffline, type OfflineConfig } from './offline';

export type Config = OfflineConfig & { dailyFullPlays: number; dailyUploads: number; maxUploadMb: number; previewSeconds: number };
type AppCtx = { sb: SupabaseClient; ready: boolean; signedIn: boolean; uid: string | null; me: Profile | null; cfg: Config };
const defaults: Config = { offlineMaxSongs: 30, offlineExpiryDays: 30, dailyFullPlays: 100, dailyUploads: 100, maxUploadMb: 40, previewSeconds: 40 };
const Ctx = createContext<AppCtx | null>(null);
export const useApp = () => { const c = useContext(Ctx); if (!c) throw new Error('AppProvider missing'); return c; };

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const tokenRef = useRef(getToken); tokenRef.current = getToken;
  // One stable client for the whole app. Clerk's session token is attached to every request, so RLS knows who is asking.
  const sb = useMemo(() => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    accessToken: async () => (await tokenRef.current()) ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  }), []);
  const [me, setMe] = useState<Profile | null>(null);
  const [cfg, setCfg] = useState<Config>(defaults);

  useEffect(() => { api<Config>('/api/config').then(setCfg).catch(() => {}); }, []);
  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) { setMe(null); return; }
    api<Profile>('/api/me', { method: 'POST' }).then(setMe).catch(() => {});
  }, [isLoaded, isSignedIn]);
  useEffect(() => {
    if (!isSignedIn) return;
    syncOffline(cfg).catch(() => {});
    const on = () => syncOffline(cfg).catch(() => {});
    window.addEventListener('online', on);
    return () => window.removeEventListener('online', on);
  }, [isSignedIn, cfg]);
  useEffect(() => { if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {}); }, []);

  const value = useMemo(() => ({ sb, ready: isLoaded, signedIn: !!isSignedIn, uid: userId ?? null, me, cfg }), [sb, isLoaded, isSignedIn, userId, me, cfg]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// ───────── Toasts
type Toast = { id: number; msg: string; kind: 'info' | 'error' | 'ok' };
const ToastCtx = createContext<(msg: string, kind?: Toast['kind']) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((msg: string, kind: Toast['kind'] = 'info') => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x.slice(-2), { id, msg, kind }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), kind === 'error' ? 6000 : 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" className="fixed left-1/2 -translate-x-1/2 z-[70] flex flex-col gap-2 w-[92vw] max-w-md bottom-40 md:bottom-28 pointer-events-none">
        {items.map((t) => (
          <div key={t.id} className={`pointer-events-auto rounded-2xl px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur-xl border animate-drop ${t.kind === 'error' ? 'bg-[#2B1611]/95 border-warn/50' : t.kind === 'ok' ? 'bg-[#10261F]/95 border-mint/40' : 'bg-plum2/95 border-white/10'}`}>{t.msg}</div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
