/**
 * Recommendations (server only). The scoring lives in Postgres (supabase/migrations/003_recommendations.sql):
 *   recommend_for_user()  Made for you + Daily Mix
 *   similar_tracks()      Because you played X, Similar songs, auto-queue
 * This file calls those functions, turns the ids into songs, and builds the Daily Mix playlist.
 * Every caller must already have checked who the user is: the service role bypasses RLS.
 */
import { db } from '@/lib/supabase-admin';
import { TRACK_COLS, type Track } from '@/lib/types';
import { primaryArtist } from '@/lib/artist';
import { logger } from '@/lib/logger';

export type Rec = Track & { reason?: string };
type Row = { track_id: string; score: number; reason: string };
export type Because = { seed: Track; tracks: Rec[] };
export type DailyMix = { id: string; name: string; tracks: Track[] };
type PlaylistRow = { id: string; name: string; generated_on: string | null };
export type HomeRecs = { madeForYou: Rec[]; because: Because[]; dailyMix: DailyMix | null };

/** Today's date in India (the app's day boundary, like the daily limits). */
export const istDay = (d = new Date()) => new Date(d.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);

export type PlayOutcome = 'played' | 'completed' | 'partial' | 'skipped';
/**
 * Classify a play from listening time and stop reason.
 * Hiding a page only records progress; it is never counted as a skip.
 */
export function playOutcome(
  listenedS: number,
  durationS: number,
  reason: 'ended' | 'switch' | 'hide',
): { outcome: PlayOutcome; listened: number; final: boolean } {
  const dur = durationS > 0 ? durationS : 180;
  const listened = Math.min(Math.round(Math.max(listenedS, 0)), dur * 3);
  const completed = reason === 'ended' || listened >= dur * 0.9;
  const skipped = !completed && reason === 'switch' && listened < Math.min(30, dur * 0.5);
  const outcome: PlayOutcome = completed
    ? 'completed'
    : skipped
      ? 'skipped'
      : reason === 'hide' && listened < 10
        ? 'played'
        : 'partial';
  return { outcome, listened, final: reason !== 'hide' };
}

/** Rows from the scoring functions to songs, in score order. Songs that vanished since are dropped. */
async function hydrate(rows: Row[]): Promise<Rec[]> {
  if (!rows.length) return [];
  const { data, error } = await db()
    .from('tracks')
    .select(TRACK_COLS)
    .in(
      'id',
      rows.map((r) => r.track_id),
    )
    .eq('status', 'ready');
  if (error) throw new Error(error.message);
  const by = new Map(((data ?? []) as Track[]).map((t) => [t.id, t]));
  return rows
    .map((r): Rec | null => {
      const t = by.get(r.track_id);
      return t ? { ...t, reason: r.reason } : null;
    })
    .filter((t): t is Rec => !!t);
}

export async function recommendForUser(
  uid: string,
  o: { limit?: number; mode?: 'discover' | 'mix'; exclude?: string[]; maxPerArtist?: number } = {},
): Promise<Rec[]> {
  const { data, error } = await db().rpc('recommend_for_user', {
    p_user: uid,
    p_limit: o.limit ?? 24,
    p_mode: o.mode ?? 'discover',
    p_exclude: o.exclude ?? [],
    p_max_per_artist: o.maxPerArtist ?? 3,
  });
  if (error) throw new Error(error.message);
  return hydrate((data ?? []) as Row[]);
}

/** Songs that fit after `trackId`. `uid` is null for guests (no personalisation). */
export async function similarTo(
  trackId: string,
  uid: string | null,
  o: { limit?: number; exclude?: string[]; maxPerArtist?: number } = {},
): Promise<Rec[]> {
  const { data, error } = await db().rpc('similar_tracks', {
    p_track: trackId,
    p_user: uid,
    p_limit: o.limit ?? 12,
    p_exclude: o.exclude ?? [],
    p_max_per_artist: o.maxPerArtist ?? 4,
  });
  if (error) throw new Error(error.message);
  return hydrate((data ?? []) as Row[]);
}

/** The last few songs the person actually listened to (not skipped), one per artist, newest first. */
async function becauseSeeds(uid: string, n: number): Promise<Track[]> {
  const since = new Date(Date.now() - 14 * 86400_000).toISOString();
  const { data, error } = await db()
    .from('play_history')
    .select(`played_at, track:tracks(${TRACK_COLS})`)
    .eq('user_id', uid)
    .neq('outcome', 'skipped')
    .gte('played_at', since)
    .order('played_at', { ascending: false })
    .limit(40);
  if (error) throw new Error(error.message);
  const seeds: Track[] = [];
  const ids = new Set<string>();
  const artists = new Set<string>();
  for (const r of (data ?? []) as any[]) {
    const t = r.track as Track | null;
    if (!t || t.status !== 'ready' || ids.has(t.id)) continue;
    const a = primaryArtist(t.artist).toLowerCase();
    if (a && a !== 'unknown artist' && artists.has(a)) continue;
    ids.add(t.id);
    artists.add(a);
    seeds.push(t);
    if (seeds.length >= n) break;
  }
  return seeds;
}

/** One shelf per recent song: songs that fit it, never repeating anything already shown on the page. */
export async function becauseYouPlayed(uid: string, shown: string[], n = 2): Promise<Because[]> {
  const seeds = await becauseSeeds(uid, n);
  const exclude = new Set(shown);
  const out: Because[] = [];
  for (const seed of seeds) {
    exclude.add(seed.id);
    const tracks = await similarTo(seed.id, uid, {
      limit: 12,
      exclude: [...exclude].slice(-150),
      maxPerArtist: 3,
    });
    tracks.forEach((t) => exclude.add(t.id));
    if (tracks.length >= 4) out.push({ seed, tracks });
  }
  return out;
}

/** Highest-scored first, but never the same artist twice in a row when avoidable. */
function spread<T extends { artist: string }>(list: T[]): T[] {
  const left = [...list];
  const out: T[] = [];
  let last = '';
  while (left.length) {
    let i = left.findIndex((t) => primaryArtist(t.artist).toLowerCase() !== last);
    if (i < 0) i = 0;
    const [t] = left.splice(i, 1);
    out.push(t);
    last = primaryArtist(t.artist).toLowerCase();
  }
  return out;
}

async function mixTracks(playlistId: string): Promise<Track[]> {
  const { data } = await db()
    .from('playlist_tracks')
    .select(`position, track:tracks(${TRACK_COLS})`)
    .eq('playlist_id', playlistId)
    .order('position');
  return ((data ?? []) as any[])
    .map((r) => r.track as Track | null)
    .filter((t): t is Track => !!t && t.status === 'ready');
}

/**
 * The person's Daily Mix: an ordinary playlist (so it shows in Library, can be shared and used by the assistant)
 * that is rebuilt the first time they open the app each day (IST). Built lazily, so no cron job is needed.
 * If they rename it, the name is kept. If they delete it, tomorrow's visit creates a new one.
 */
export async function ensureDailyMix(uid: string): Promise<DailyMix | null> {
  const today = istDay();
  const get = async () =>
    (
      await db()
        .from('playlists')
        .select('id,name,generated_on')
        .eq('owner', uid)
        .eq('kind', 'daily_mix')
        .maybeSingle()
    ).data as PlaylistRow | null;
  let pl: PlaylistRow | null = await get();
  if (pl && pl.generated_on === today) {
    const tracks = await mixTracks(pl.id);
    return tracks.length ? { id: pl.id, name: pl.name, tracks } : null;
  }

  const picks = await recommendForUser(uid, { limit: 30, mode: 'mix', maxPerArtist: 4 });
  if (picks.length < 5) return pl ? { id: pl.id, name: pl.name, tracks: await mixTracks(pl.id) } : null; // nothing worth making yet

  if (!pl) {
    const ins = await db()
      .from('playlists')
      .insert({ owner: uid, name: 'Daily Mix', kind: 'daily_mix', generated_on: today })
      .select('id,name,generated_on')
      .single();
    if (ins.error) {
      pl = await get();
      if (!pl) throw new Error(ins.error.message);
      /* lost a race: the other request builds it */ return {
        id: pl.id,
        name: pl.name,
        tracks: await mixTracks(pl.id),
      };
    }
    pl = ins.data as PlaylistRow;
  } else {
    // Claim today's rebuild so two open tabs do not both rewrite it.
    const claim = await db()
      .from('playlists')
      .update({ generated_on: today })
      .eq('id', pl.id)
      .or(`generated_on.is.null,generated_on.lt.${today}`)
      .select('id');
    if (!claim.data?.length) return { id: pl.id, name: pl.name, tracks: await mixTracks(pl.id) };
  }

  const ordered = spread(picks);
  try {
    await db().from('playlist_tracks').delete().eq('playlist_id', pl!.id);
    const { error } = await db()
      .from('playlist_tracks')
      .insert(ordered.map((t, position) => ({ playlist_id: pl!.id, track_id: t.id, position })));
    if (error) throw new Error(error.message);
  } catch (e) {
    await db().from('playlists').update({ generated_on: null }).eq('id', pl!.id); // try again on the next visit
    throw e;
  }
  return { id: pl!.id, name: pl!.name, tracks: ordered.map(({ reason: _r, ...t }) => t) };
}

/** Everything the Home page needs in one request. */
export async function homeRecs(uid: string): Promise<HomeRecs> {
  const [madeForYou, dailyMix] = await Promise.all([
    recommendForUser(uid, { limit: 24, mode: 'discover' }),
    ensureDailyMix(uid).catch((e) => {
      logger.error('daily mix failed', e);
      return null;
    }),
  ]);
  const shown = [...madeForYou.map((t) => t.id), ...(dailyMix?.tracks.map((t) => t.id) ?? [])];
  const because = await becauseYouPlayed(uid, shown).catch((e) => {
    logger.error('because-you-played failed', e);
    return [] as Because[];
  });
  return { madeForYou, because, dailyMix };
}
