'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@clerk/nextjs';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Profile } from './types';
import { api } from './format';
import { syncOffline, type OfflineConfig } from './offline';
import { forgetRecs } from '@/features/home/recsCache';
import { clearPrivateQueries } from './query';

export type Config = OfflineConfig & {
  dailyFullPlays: number;
  dailyUploads: number;
  maxUploadMb: number;
  previewSeconds: number;
};
type AppCtx = {
  sb: SupabaseClient;
  ready: boolean;
  signedIn: boolean;
  uid: string | null;
  me: Profile | null;
  cfg: Config;
  refreshMe: () => Promise<void>;
  isAdmin: boolean;
};
const ME_FRESH_MS = 10 * 60_000;
const WARM_EVERY_MS = 12 * 3600_000;
const defaults: Config = {
  offlineMaxSongs: 30,
  offlineExpiryDays: 30,
  dailyFullPlays: 100,
  dailyUploads: 100,
  maxUploadMb: 40,
  previewSeconds: 40,
};
const Ctx = createContext<AppCtx | null>(null);
export const useApp = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('AppProvider missing');
  return c;
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const tokenRef = useRef(getToken);
  tokenRef.current = getToken;
  // One stable client for the whole app. Clerk's session token is attached to every request, so RLS knows who is asking.
  const sb = useMemo(
    () =>
      createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        accessToken: async () => (await tokenRef.current()) ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      }),
    [],
  );
  const [me, setMe] = useState<Profile | null>(null);
  const [cfg, setCfg] = useState<Config>(() => {
    try {
      return { ...defaults, ...JSON.parse(localStorage.getItem('lg_cfg') || '{}') };
    } catch {
      return defaults;
    }
  });
  // Offline: Clerk can't load without a network, so fall back to the last signed-in session so saved songs still play in full.
  const [cached, setCached] = useState<{ uid: string; me: Profile } | null>(null);
  useEffect(() => {
    try {
      if (!navigator.onLine) {
        const raw = localStorage.getItem('lg_session');
        if (raw) setCached(JSON.parse(raw));
      }
    } catch {}
  }, []);

  useEffect(() => {
    api<Config>('/api/config')
      .then((c) => {
        setCfg(c);
        try {
          localStorage.setItem('lg_cfg', JSON.stringify(c));
        } catch {}
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setMe(null);
      return;
    }
    // A profile fetched in the last 10 minutes is reused: no request on reloads, tab restores or app launches.
    // Anything that changes the profile (onboarding, settings) calls refreshMe(), which always asks the server.
    try {
      const s = JSON.parse(localStorage.getItem('lg_session') || 'null');
      if (s?.uid === userId && s.me && Date.now() - (s.at ?? 0) < ME_FRESH_MS) {
        setMe(s.me);
        return;
      }
    } catch {}
    api<Profile>('/api/me', { method: 'POST' })
      .then((p) => {
        setMe(p);
        try {
          localStorage.setItem('lg_session', JSON.stringify({ uid: userId, me: p, at: Date.now() }));
        } catch {}
      })
      .catch(() => {});
  }, [isLoaded, isSignedIn]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      // Signed out: forget the cached session, pages and personal lists so the next person on this device starts clean.
      try {
        ['lg_session', 'lg_cache_favs', 'lg_cache_hist', 'lg_cache_recs', 'lg_player', 'lg_warm_at'].forEach(
          (k) => localStorage.removeItem(k),
        );
      } catch {}
      try {
        caches.delete('geet-pages-v2');
      } catch {}
      forgetRecs();
      clearPrivateQueries();
    }
  }, [isLoaded, isSignedIn]);
  useEffect(() => {
    if (!isSignedIn) return;
    syncOffline(cfg).catch(() => {}); // skips itself if it ran in the last 10 minutes
    const on = () => syncOffline(cfg, true).catch(() => {});
    window.addEventListener('online', on);
    return () => window.removeEventListener('online', on);
  }, [isSignedIn, cfg.offlineMaxSongs, cfg.offlineExpiryDays]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!isSignedIn || !navigator.onLine) return;
    // Warm the page cache so the same screens open offline (the service worker stores these HTML responses).
    // Each page is a server render, so do it at most twice a day, when the browser is idle, never on Data Saver, one page at a time.
    let last = 0;
    try {
      last = Number(localStorage.getItem('lg_warm_at') || 0);
    } catch {}
    if (
      Date.now() - last < WARM_EVERY_MS ||
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    )
      return;
    const pages = ['/', '/search', '/library', '/friends', '/assistant', '/inbox'];
    let off = false;
    const idle =
      (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number })
        .requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 4000));
    idle(
      async () => {
        if (off) return;
        try {
          localStorage.setItem('lg_warm_at', String(Date.now()));
        } catch {}
        for (const u of pages) {
          if (off || !navigator.onLine) break;
          await fetch(u, { headers: { Accept: 'text/html' } }).catch(() => {});
          await new Promise((r) => setTimeout(r, 500));
        }
      },
      { timeout: 15_000 },
    );
    return () => {
      off = true;
    };
  }, [isSignedIn]);
  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const p = await api<Profile>('/api/me', { method: 'POST' });
      setMe(p);
      try {
        localStorage.setItem('lg_session', JSON.stringify({ uid: userId, me: p, at: Date.now() }));
      } catch {}
    } catch {}
  }, [userId]);

  const offlineMode = !isLoaded && !!cached;
  const value = useMemo<AppCtx>(
    () =>
      offlineMode
        ? {
            sb,
            ready: true,
            signedIn: true,
            uid: cached!.uid,
            me: cached!.me,
            cfg,
            refreshMe,
            isAdmin: cached!.me?.role === 'admin',
          }
        : {
            sb,
            ready: isLoaded,
            signedIn: !!isSignedIn,
            uid: userId ?? null,
            me,
            cfg,
            refreshMe,
            isAdmin: me?.role === 'admin',
          },
    [sb, isLoaded, isSignedIn, userId, me, cfg, offlineMode, cached, refreshMe],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// ───────── Toasts
type Toast = { id: number; msg: string; kind: 'info' | 'error' | 'ok'; href?: string };
const ToastCtx = createContext<(msg: string, kind?: Toast['kind']) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { sb, uid, ready, signedIn } = useApp();
  const pathname = usePathname();
  const [items, setItems] = useState<Toast[]>([]);
  const seenMessages = useRef(new Set<string>());
  const pathRef = useRef(pathname);
  pathRef.current = pathname; // read inside the handler, so navigating never re-subscribes
  const names = useRef(new Map<string, string>()); // sender id -> display name, looked up once
  const push = useCallback((msg: string, kind: Toast['kind'] = 'info', href?: string) => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x.slice(-2), { id, msg, kind, href }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), href || kind === 'error' ? 6000 : 3500);
  }, []);
  useEffect(() => {
    if (!ready || !signedIn || !uid) return;
    let off = false;
    const channel = sb
      .channel(`message-notifications:${uid}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        async ({ new: row }) => {
          const message = row as {
            id: string;
            sender: string;
            type: string;
            body: string;
            jam_id: string | null;
          };
          if (off || message.sender === uid || seenMessages.current.has(message.id)) return;
          seenMessages.current.add(message.id);
          if (pathRef.current === `/chat/${message.sender}`) return;

          let name: string = names.current.get(message.sender) ?? '';
          if (!name) {
            const { data: sender } = await sb
              .from('profiles')
              .select('display_name')
              .eq('id', message.sender)
              .maybeSingle();
            name = sender?.display_name || 'A friend';
            if (sender?.display_name) names.current.set(message.sender, sender.display_name);
          }
          if (off) return;
          const text =
            message.type === 'jam'
              ? `${name} invited you to a jam.`
              : message.type === 'track'
                ? `${name} shared a song.`
                : `Message from ${name}: ${message.body.slice(0, 100)}`;
          const href =
            message.type === 'jam' && message.jam_id ? `/jam/${message.jam_id}` : `/chat/${message.sender}`;
          push(text, 'info', href);
        },
      )
      .subscribe();
    return () => {
      off = true;
      sb.removeChannel(channel);
    };
  }, [sb, uid, ready, signedIn, push]);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        className="fixed left-1/2 -translate-x-1/2 z-[70] flex flex-col gap-2 w-[92vw] max-w-md bottom-[calc(144px+var(--safe-b))] md:bottom-28 pointer-events-none"
      >
        {items.map((t) => {
          const className = `pointer-events-auto flex items-center gap-3 min-h-12 rounded-lg px-4 py-2 text-sm font-semibold text-white shadow-lift animate-drop ${t.kind === 'error' ? 'bg-[#3a1d14] border-l-4 border-warn' : 'bg-[#2a2a2a]'}`;
          const body = (
            <>
              {t.kind === 'ok' && (
                <span
                  className="grid place-items-center size-5 shrink-0 rounded-full bg-accent text-black text-xs font-black"
                  aria-hidden
                >
                  ✓
                </span>
              )}
              {t.kind === 'error' && (
                <span
                  className="grid place-items-center size-5 shrink-0 rounded-full bg-warn text-black text-xs font-black"
                  aria-hidden
                >
                  !
                </span>
              )}
              <span className="flex-1">{t.msg}</span>
            </>
          );
          return t.href ? (
            <Link key={t.id} href={t.href} className={`${className} hover:bg-[#333]`}>
              {body}
            </Link>
          ) : (
            <div key={t.id} role={t.kind === 'error' ? 'alert' : 'status'} className={className}>
              {body}
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}
