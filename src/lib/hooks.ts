'use client';
import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { TRACK_COLS, type Track } from './types';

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

const cache = new Map<string, { at: number; rows: Track[] }>();
/** Search the catalog. Results are cached for a minute to protect database egress. */
export async function searchTracks(q: string, limit: number): Promise<Track[]> {
  const term = q.replace(/[%,()]/g, ' ').trim();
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
