'use client';
/**
 * Client-side query store: the UI's own cache layer, so screens open instantly and the backend is asked as rarely as possible.
 *
 * - One shared cache for the whole tab (Home, Search and Library reuse each other's data; moving between them costs no request).
 * - Stale-while-revalidate: cached data is shown at once; it is refreshed in the background only when older than `staleMs`.
 * - In-flight de-duplication: any number of components asking for one key trigger ONE request.
 * - Mutations call `invalidate(prefix)` (mark stale, refetch what is on screen) or `setQueryData` (optimistic update, no request).
 * - Optional `persist` keeps catalog (non-personal) data in localStorage so a reload or app launch paints from the device first.
 *
 * Rules: personal data MUST carry the user id in its key (`favs:${uid}`) and everything is wiped on sign-out (`clearQueries`).
 * Data fetched while offline is stored as already-stale so it is replaced as soon as the network is back.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

type Entry = {
  data?: unknown;
  has: boolean;
  at: number;
  inflight?: Promise<unknown>;
  fn?: () => Promise<unknown>;
  subs: Set<() => void>;
};

const store = new Map<string, Entry>();
const PERSIST = 'lg_q:';
const MAX_PERSIST_BYTES = 200_000;
const PUBLIC_PREFIXES = ['cat:', 'search:', 'artist:', 'similar:'];
const online = () => typeof navigator === 'undefined' || navigator.onLine !== false;
const entry = (key: string): Entry => {
  let e = store.get(key);
  if (!e) {
    e = { has: false, at: 0, subs: new Set() };
    store.set(key, e);
  }
  return e;
};
const notify = (e: Entry) => e.subs.forEach((f) => f());

/** What is cached right now (fresh or stale), without touching the network. */
export function peekQuery<T>(key: string): T | undefined {
  const e = store.get(key);
  return e?.has ? (e.data as T) : undefined;
}

/** Load `key` through the cache. A fresh entry (younger than `staleMs`) is returned as is; concurrent callers share one request; `force` skips both. */
export function fetchQuery<T>(
  key: string,
  fn: () => Promise<T>,
  opts: { force?: boolean; persist?: boolean; staleMs?: number } = {},
): Promise<T> {
  const e = entry(key);
  e.fn = fn;
  if (!opts.force && opts.staleMs && e.has && Date.now() - e.at < opts.staleMs)
    return Promise.resolve(e.data as T); // still fresh: no request
  if (e.inflight && !opts.force) return e.inflight as Promise<T>;
  const p: Promise<T> = fn().then((data) => {
    e.data = data;
    e.has = true;
    e.at = online() ? Date.now() : 0;
    if (opts.persist && e.at) writePersisted(key, e.at, data);
    return data;
  });
  e.inflight = p;
  const done = () => {
    if (e.inflight === p) e.inflight = undefined;
    notify(e);
  };
  p.then(done, done);
  return p;
}

/** Replace cached data directly (optimistic update). Keeps freshness unless `stale` is set. Does nothing if the key was never loaded and no value is given. */
export function setQueryData<T>(
  key: string,
  next: T | ((old: T | undefined) => T),
  opts: { stale?: boolean } = {},
) {
  const e = entry(key);
  e.data =
    typeof next === 'function'
      ? (next as (old: T | undefined) => T)(e.has ? (e.data as T) : undefined)
      : next;
  e.has = true;
  if (!e.at || opts.stale) e.at = opts.stale ? 0 : Date.now();
  notify(e);
}

/**
 * Mark every key that starts with `prefix` as stale. Keys that are on screen refetch now (`refetch: false` leaves them until
 * their next mount, for data nobody needs live, such as listening history while a song plays).
 */
export function invalidate(prefix: string, opts: { refetch?: boolean } = {}) {
  for (const [key, e] of store) {
    if (!key.startsWith(prefix)) continue;
    e.at = 0;
    if (opts.refetch !== false && e.subs.size && e.fn)
      void fetchQuery(key, e.fn, { force: true, persist: isPersisted(key) }).catch(() => {});
  }
}

/** Keep at most `max` entries under `prefix` (oldest first), never dropping one that is on screen. For unbounded keys such as search terms. */
export function pruneQueries(prefix: string, max: number) {
  const keys = [...store.keys()].filter((k) => k.startsWith(prefix));
  for (const k of keys.slice(0, Math.max(0, keys.length - max)))
    if (!store.get(k)!.subs.size) store.delete(k);
}

/** Forget everything (sign-out): the next person on this device must never see the previous person's data. */
export function clearQueries() {
  store.clear();
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PERSIST))
      .forEach((k) => localStorage.removeItem(k));
  } catch {}
}

/** Forget user-scoped data on sign-out while keeping the public catalog useful for guests. */
export function clearPrivateQueries() {
  for (const key of store.keys()) {
    if (!PUBLIC_PREFIXES.some((prefix) => key.startsWith(prefix))) store.delete(key);
  }
  try {
    Object.keys(localStorage)
      .filter(
        (k) =>
          k.startsWith(PERSIST) &&
          !PUBLIC_PREFIXES.some((prefix) => k.slice(PERSIST.length).startsWith(prefix)),
      )
      .forEach((k) => localStorage.removeItem(k));
  } catch {}
}

// ───────── persistence (catalog data only)
const persisted = new Set<string>();
const isPersisted = (key: string) => persisted.has(key);
function writePersisted(key: string, at: number, data: unknown) {
  try {
    const raw = JSON.stringify({ at, data });
    if (raw.length <= MAX_PERSIST_BYTES) localStorage.setItem(PERSIST + key, raw);
  } catch {}
}
function readPersisted(key: string): { at: number; data: unknown } | null {
  try {
    const v = JSON.parse(localStorage.getItem(PERSIST + key) || 'null');
    return v && typeof v.at === 'number' ? v : null;
  } catch {
    return null;
  }
}

// Back online: everything cached may be out of date, and offline results were never "fresh" anyway.
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => invalidate(''));
}

export type QueryOpts = { staleMs?: number; enabled?: boolean; persist?: boolean };

/**
 * Cached, de-duplicated load. `key === null` (or `enabled: false`) does nothing.
 * `loading` is true only while there is nothing to show yet; a background refresh never flips it, so screens do not flash.
 */
export function useQuery<T>(key: string | null, fn: () => Promise<T>, opts: QueryOpts = {}) {
  const { staleMs = 60_000, enabled = true, persist = false } = opts;
  const active = enabled && key !== null;
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const [, tick] = useState(0);
  const [failed, setFailed] = useState<{ key: string; msg: string } | null>(null);

  const run = useCallback(
    (force: boolean) => {
      if (!key) return Promise.resolve();
      return fetchQuery(key, () => fnRef.current(), { force, persist }).then(
        () => {
          setFailed(null);
        },
        (err: any) => {
          // A failed background refresh keeps showing the data we already have; only an empty screen reports the error.
          if (!store.get(key)?.has) setFailed({ key, msg: err?.message ?? 'Something went wrong' });
        },
      );
    },
    [key, persist],
  );

  useEffect(() => {
    if (!active || !key) return;
    const e = entry(key);
    e.fn = () => fnRef.current();
    if (persist) persisted.add(key);
    const rerender = () => tick((n) => n + 1);
    e.subs.add(rerender);
    if (persist && !e.has) {
      const saved = readPersisted(key);
      if (saved) {
        e.data = saved.data;
        e.has = true;
        e.at = saved.at;
        rerender();
      }
    }
    if (!e.has || Date.now() - e.at > staleMs) void run(false);
    return () => {
      e.subs.delete(rerender);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, active]);

  const e = key ? store.get(key) : undefined;
  const has = !!e?.has;
  const error = !has && failed && failed.key === key ? failed.msg : null;
  const reload = useCallback(() => {
    void run(true);
  }, [run]);
  const setData = useCallback(
    (next: T) => {
      if (key) setQueryData<T>(key, next);
    },
    [key],
  );
  return { data: has ? (e!.data as T) : null, error, loading: active && !has && !error, reload, setData };
}
