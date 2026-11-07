/** Personal lists for the Library and Home pages: favourites and listening history. The last copy is kept on the device so the same screens work offline. */
import type { SupabaseClient } from '@supabase/supabase-js';
import { TRACK_COLS, type HistoryRow, type Track } from './types';

const offline = () => typeof navigator !== 'undefined' && !navigator.onLine;
const readCache = <T>(key: string, fallback: T): T => {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null');
    return v ?? fallback;
  } catch {
    return fallback;
  }
};
const writeCache = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};

export async function favouriteTracks(sb: SupabaseClient, uid: string): Promise<Track[]> {
  if (offline()) return readCache<Track[]>('lg_cache_favs', []);
  const { data, error } = await sb
    .from('favorites')
    .select(`created_at, track:tracks(${TRACK_COLS})`)
    .eq('user_id', uid)
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw new Error(error.message);
  const list = ((data ?? []) as any[])
    .map((r) => r.track as Track | null)
    .filter((t): t is Track => !!t && t.status === 'ready');
  writeCache('lg_cache_favs', list.slice(0, 200));
  return list;
}

export async function historyRows(sb: SupabaseClient, uid: string, limit = 150): Promise<HistoryRow[]> {
  if (offline()) return readCache<HistoryRow[]>('lg_cache_hist', []);
  const { data, error } = await sb
    .from('play_history')
    .select(`id,played_at, track:tracks(${TRACK_COLS})`)
    .eq('user_id', uid)
    .order('played_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  const rows = ((data ?? []) as any[]).filter((r) => r.track && r.track.status === 'ready') as HistoryRow[];
  writeCache('lg_cache_hist', rows.slice(0, 100));
  return rows;
}

/** One entry per song, newest play first (for "Recently played" rows). */
export function recentTracks(rows: HistoryRow[], limit = 12): Track[] {
  const seen = new Set<string>();
  const out: Track[] = [];
  for (const r of rows) {
    if (r.track && !seen.has(r.track.id)) {
      seen.add(r.track.id);
      out.push(r.track);
      if (out.length >= limit) break;
    }
  }
  return out;
}

/** "Today", "Yesterday" or a short date, in the person's own timezone. */
export function dayLabel(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 86400_000);
  if (diff <= 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });
}
export const clockTime = (iso: string) =>
  new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
