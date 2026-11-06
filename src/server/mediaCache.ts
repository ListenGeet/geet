/**
 * Shared caches for the audio hot path. Everything here is keyed by FILE, not by person, so it is safe to share.
 * Who may hear which file (guest preview vs full, daily quota) is decided BEFORE these are consulted.
 */
import { TtlCache } from '@/lib/cache';
import { db } from '@/lib/supabase-admin';
import { getStorage } from '@/lib/storage';

export type FileRow = { kind: 'full' | 'preview'; path: string; bytes: number };
export type TrackAudio = { id: string; status: string; files: FileRow[] };

/** Track status + file paths in one round trip. 30 s: a takedown reaches every warm instance within half a minute. */
export const trackAudio = new TtlCache<TrackAudio | null>({ ttlMs: 30_000, staleMs: 0, max: 1000 });

export function loadTrackAudio(id: string) {
  return trackAudio.get(id, async () => {
    const { data } = await db()
      .from('tracks')
      .select('id,status,track_files(kind,path,bytes)')
      .eq('id', id)
      .maybeSingle();
    if (!data) return null;
    return {
      id: data.id as string,
      status: data.status as string,
      files: ((data as any).track_files ?? []) as FileRow[],
    };
  });
}

const SIGN_TTL_S = 60 * 60 * 2;
/**
 * Signed URLs are expensive to mint and, if they change on every call, defeat the browser cache (every replay or
 * preload re-downloads the file). We reuse one per path for half its life, so a client always gets >= 1 h of validity
 * and repeated requests for the same song return the SAME URL.
 */
const urls = new TtlCache<string>({ ttlMs: (SIGN_TTL_S / 2) * 1000, max: 2000 });
export const signedAudioUrl = (path: string) =>
  urls.get(path, () => getStorage().signedRead(path, SIGN_TTL_S));

/** Covers: signed for 3 days so a CDN may hold the redirect for a day without ever pointing at an expired URL. */
const COVER_SIGN_S = 60 * 60 * 24 * 3;
const coverUrls = new TtlCache<string>({ ttlMs: 60 * 60 * 24 * 1000, max: 2000 });
export const signedCoverUrl = (path: string) =>
  coverUrls.get(path, () => getStorage().signedRead(path, COVER_SIGN_S));
const coverPaths = new TtlCache<string | null>({ ttlMs: 5 * 60_000, staleMs: 60 * 60_000, max: 2000 });
export const coverPathFor = (table: 'tracks' | 'playlists', id: string) =>
  coverPaths.get(`${table}:${id}`, async () => {
    const { data } = await db().from(table).select('cover_path').eq('id', id).maybeSingle();
    return (data?.cover_path as string | null) ?? null;
  });

/** Call after a takedown or replacement so THIS instance stops serving the old file. */
export function forgetTrack(id: string) {
  trackAudio.delete(id);
}

/** Fire-and-forget egress estimate (bytes of the file we just authorised). Never blocks or fails a request. */
export function recordEgress(kind: 'full' | 'preview' | 'cover' | 'offline', bytes: number) {
  void Promise.resolve(db().rpc('add_egress', { p_kind: kind, p_bytes: Math.round(bytes) })).catch(() => {});
}
