'use client';
import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { TRACK_COLS, type Track } from './types';
import { savedAsTracks } from './offline';
import { primaryArtist } from './artist';

const catalog = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

export function useLoad<T>(fn: () => Promise<T>, deps: unknown[], enabled = true) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let off = false; setLoading(true);
    fn().then((d) => { if (!off) { setData(d); setError(null); } }).catch((e) => !off && setError(e.message ?? 'Something went wrong')).finally(() => !off && setLoading(false));
    return () => { off = true; };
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
    const u = () => setOn(true), d = () => setOn(false);
    window.addEventListener('online', u); window.addEventListener('offline', d);
    return () => { window.removeEventListener('online', u); window.removeEventListener('offline', d); };
  }, []);
  return on;
}
const isOffline = () => typeof navigator !== 'undefined' && !navigator.onLine;
const matches = (t: Track, term: string) => !term || `${t.title} ${t.artist} ${t.album}`.toLowerCase().includes(term.toLowerCase());

const cache = new Map<string, { at: number; rows: Track[] }>();
/** Search the catalog. Results are cached for a minute to protect database egress. */
export async function searchTracks(q: string, limit: number): Promise<Track[]> {
  const term = q.replace(/[%,()]/g, ' ').trim();
  if (isOffline()) return savedAsTracks().filter((t) => matches(t, term)).slice(0, limit);
  const key = `${term}|${limit}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 60_000) return hit.rows;
  let query = catalog.from('tracks').select(TRACK_COLS).eq('status', 'ready');
  if (term) query = query.or(`title.ilike.%${term}%,artist.ilike.%${term}%,album.ilike.%${term}%`);
  const { data, error } = await query.order('created_at', { ascending: false }).limit(limit);
  if (error) throw new Error(error.message);
  cache.set(key, { at: Date.now(), rows: (data as Track[]) ?? [] });
  return (data as Track[]) ?? [];
}

export async function popularTracks(limit: number): Promise<Track[]> {
  if (isOffline()) return savedAsTracks().slice(0, limit);
  const { data, error } = await catalog.from('tracks').select(TRACK_COLS).eq('status', 'ready')
    .order('plays', { ascending: false }).order('created_at', { ascending: false }).limit(limit);
  if (error) throw new Error(error.message);
  return (data as Track[]) ?? [];
}

export type ArtistInfo = { name: string; count: number; coverId: string; hasCover: boolean };
const norm = (s: string) => s.trim().toLocaleLowerCase();
const isUnknown = (s: string) => !s.trim() || norm(s) === 'unknown artist';

/** Every artist in the catalog (grouped case-insensitively), most songs first. One light query, cached for a minute. */
let artistCache: { at: number; rows: ArtistInfo[] } | null = null;
export async function artistIndex(): Promise<ArtistInfo[]> {
  if (isOffline()) return groupArtists(savedAsTracks());
  if (artistCache && Date.now() - artistCache.at < 60_000) return artistCache.rows;
  const { data, error } = await catalog.from('tracks').select('id,artist,cover_path').eq('status', 'ready').order('plays', { ascending: false }).limit(1000);
  if (error) throw new Error(error.message);
  const rows = groupArtists((data ?? []) as Pick<Track, 'id' | 'artist' | 'cover_path'>[]);
  artistCache = { at: Date.now(), rows };
  return rows;
}
function groupArtists(list: Pick<Track, 'id' | 'artist' | 'cover_path'>[]): ArtistInfo[] {
  const m = new Map<string, ArtistInfo>();
  for (const t of list) {
    const name = primaryArtist(t.artist);
    if (isUnknown(name)) continue;
    const k = norm(name); const g = m.get(k);
    if (g) { g.count++; if (!g.hasCover && t.cover_path) { g.coverId = t.id; g.hasCover = true; } }
    else m.set(k, { name, count: 1, coverId: t.id, hasCover: !!t.cover_path });
  }
  return [...m.values()].sort((a, b) => b.count - a.count);
}

/** All songs by one artist (case-insensitive exact match on the artist name). */
export async function artistTracks(name: string): Promise<Track[]> {
  if (isOffline()) return savedAsTracks().filter((t) => norm(primaryArtist(t.artist)) === norm(name));
  const pattern = name.trim().replace(/[\\%_]/g, (c) => `\\${c}`);
  const query = () => catalog.from('tracks').select(TRACK_COLS).eq('status', 'ready')
    .order('plays', { ascending: false }).order('created_at', { ascending: false }).limit(500);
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
