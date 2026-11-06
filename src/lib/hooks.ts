'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { TRACK_COLS, type Track } from './types';
import { savedAsTracks } from './offline';
import { primaryArtist } from './artist';
import { fetchQuery, pruneQueries, useQuery } from './query';

const catalog = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  },
);

export function useLoad<T>(fn: () => Promise<T>, deps: unknown[], enabled = true) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let off = false;
    setLoading(true);
    fn()
      .then((d) => {
        if (!off) {
          setData(d);
          setError(null);
        }
      })
      .catch((e) => !off && setError(e.message ?? 'Something went wrong'))
      .finally(() => !off && setLoading(false));
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n, enabled]);
  const reload = useCallback(() => setN((x) => x + 1), []);
  return { data, error, loading, reload, setData };
}

/** True while the browser has a network connection. */
export function useOnline() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    setOn(navigator.onLine);
    const u = () => setOn(true),
      d = () => setOn(false);
    window.addEventListener('online', u);
    window.addEventListener('offline', d);
    return () => {
      window.removeEventListener('online', u);
      window.removeEventListener('offline', d);
    };
  }, []);
  return on;
}
const isOffline = () => typeof navigator !== 'undefined' && !navigator.onLine;
const matches = (t: Track, term: string) =>
  !term || `${t.title} ${t.artist} ${t.album}`.toLowerCase().includes(term.toLowerCase());

/** How long catalog lists stay fresh in the UI cache. Songs are added by admins, not by the minute. */
export const CATALOG_STALE_MS = 2 * 60_000;
const CATALOG_PAGE = 60;

/** Newest songs. One query shared by every screen; callers slice what they need. */
export async function newestTracks(): Promise<Track[]> {
  if (isOffline()) return savedAsTracks().slice(0, CATALOG_PAGE);
  const { data, error } = await catalog
    .from('tracks')
    .select(TRACK_COLS)
    .eq('status', 'ready')
    .order('created_at', { ascending: false })
    .limit(CATALOG_PAGE);
  if (error) throw new Error(error.message);
  return (data as Track[]) ?? [];
}

/** Cache key for a search; use with `useQuery` so going back to an earlier search is instant. */
export const searchKey = (q: string, limit: number) =>
  `search:${q
    .replace(/[%,()]/g, ' ')
    .trim()
    .toLowerCase()}|${limit}`;

/** Search the catalog. Results go through the UI cache (see lib/query.ts), so repeating a search costs nothing for a minute. */
export async function searchTracks(q: string, limit: number): Promise<Track[]> {
  const term = q.replace(/[%,()]/g, ' ').trim();
  if (isOffline())
    return savedAsTracks()
      .filter((t) => matches(t, term))
      .slice(0, limit);
  if (!term)
    return (await fetchQuery('cat:newest', newestTracks, { persist: true, staleMs: CATALOG_STALE_MS })).slice(
      0,
      limit,
    );
  const rows = await fetchQuery(
    searchKey(term, limit),
    async () => {
      const { data, error } = await catalog
        .from('tracks')
        .select(TRACK_COLS)
        .eq('status', 'ready')
        .or(`title.ilike.%${term}%,artist.ilike.%${term}%,album.ilike.%${term}%`)
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw new Error(error.message);
      return (data as Track[]) ?? [];
    },
    { staleMs: 60_000 },
  );
  pruneQueries('search:', 40);
  return rows;
}

export async function popularTracks(limit: number): Promise<Track[]> {
  if (isOffline()) return savedAsTracks().slice(0, limit);
  return (await fetchQuery('cat:popular', fetchPopular, { persist: true, staleMs: CATALOG_STALE_MS })).slice(
    0,
    limit,
  );
}
async function fetchPopular(): Promise<Track[]> {
  if (isOffline()) return savedAsTracks().slice(0, CATALOG_PAGE);
  const { data, error } = await catalog
    .from('tracks')
    .select(TRACK_COLS)
    .eq('status', 'ready')
    .order('plays', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(CATALOG_PAGE);
  if (error) throw new Error(error.message);
  return (data as Track[]) ?? [];
}

const CATALOG = { staleMs: CATALOG_STALE_MS, persist: true } as const;
const head = <T>(
  r: { data: T[] | null; error: string | null; loading: boolean; reload: () => void },
  limit: number,
) => ({ ...r, data: r.data ? r.data.slice(0, limit) : null });

/** Newest songs for a screen. Home and Search share one cached request. */
export function useNewest(enabled: boolean, limit = CATALOG_PAGE) {
  const r = useQuery<Track[]>('cat:newest', newestTracks, { ...CATALOG, enabled });
  const { data, error, loading, reload } = r;
  return useMemo(() => head({ data, error, loading, reload }, limit), [data, error, loading, reload, limit]);
}
/** Most played songs for a screen. Home and Search share one cached request. */
export function usePopular(enabled: boolean, limit = CATALOG_PAGE) {
  const r = useQuery<Track[]>('cat:popular', fetchPopular, { ...CATALOG, enabled });
  const { data, error, loading, reload } = r;
  return useMemo(() => head({ data, error, loading, reload }, limit), [data, error, loading, reload, limit]);
}
/** Every artist, from the cached index (one query for the whole app). */
export function useArtists(enabled = true) {
  return useQuery<ArtistInfo[]>('cat:artists', artistIndex, { staleMs: 5 * 60_000, persist: true, enabled });
}

export type ArtistInfo = { name: string; count: number; coverId: string; hasCover: boolean };
const norm = (s: string) => s.trim().toLocaleLowerCase();
const isUnknown = (s: string) => !s.trim() || norm(s) === 'unknown artist';

/** Every artist in the catalog (grouped case-insensitively), most songs first. One light query; callers go through `useArtists` (UI cache). */
export async function artistIndex(): Promise<ArtistInfo[]> {
  if (isOffline()) return groupArtists(savedAsTracks());
  const { data, error } = await catalog
    .from('tracks')
    .select('id,artist,cover_path')
    .eq('status', 'ready')
    .order('plays', { ascending: false })
    .limit(1000);
  if (error) throw new Error(error.message);
  return groupArtists((data ?? []) as Pick<Track, 'id' | 'artist' | 'cover_path'>[]);
}
function groupArtists(list: Pick<Track, 'id' | 'artist' | 'cover_path'>[]): ArtistInfo[] {
  const m = new Map<string, ArtistInfo>();
  for (const t of list) {
    const name = primaryArtist(t.artist);
    if (isUnknown(name)) continue;
    const k = norm(name);
    const g = m.get(k);
    if (g) {
      g.count++;
      if (!g.hasCover && t.cover_path) {
        g.coverId = t.id;
        g.hasCover = true;
      }
    } else m.set(k, { name, count: 1, coverId: t.id, hasCover: !!t.cover_path });
  }
  return [...m.values()].sort((a, b) => b.count - a.count);
}

/** All songs by one artist (case-insensitive exact match on the artist name). */
export async function artistTracks(name: string): Promise<Track[]> {
  if (isOffline()) return savedAsTracks().filter((t) => norm(primaryArtist(t.artist)) === norm(name));
  const pattern = name.trim().replace(/[\\%_]/g, (c) => `\\${c}`);
  const query = () =>
    catalog
      .from('tracks')
      .select(TRACK_COLS)
      .eq('status', 'ready')
      .order('plays', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(500);
  const [exact, credited] = await Promise.all([
    query().ilike('artist', pattern),
    query().ilike('artist', `${pattern},%`),
  ]);
  if (exact.error) throw new Error(exact.error.message);
  if (credited.error) throw new Error(credited.error.message);
  const rows = new Map<string, Track>();
  for (const t of [...(exact.data ?? []), ...(credited.data ?? [])] as Track[]) {
    if (norm(primaryArtist(t.artist)) === norm(name)) rows.set(t.id, t);
  }
  return [...rows.values()].sort((a, b) => b.plays - a.plays || b.created_at.localeCompare(a.created_at));
}
