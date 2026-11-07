import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { z } from 'zod';
import { handle, HttpError, requireUser } from '@/lib/api';
import { rateLimit, policies, clientIp } from '@/lib/ratelimit';
import { db } from '@/lib/supabase-admin';
import { looksSynced, parseLyrics } from '@/lib/lyrics';

const GUEST_LINES = 4;
const RETRY_AFTER_MS = 7 * 86400_000; // after a miss on LRCLIB, look again after a week

async function canEdit(userId: string, trackUploader: string) {
  if (userId === trackUploader) return true;
  const { data } = await db().from('profiles').select('role').eq('id', userId).maybeSingle();
  return data?.role === 'admin';
}

/** Looks the song up on LRCLIB (free, community-run). Returns LRC text, plain text or null. */
async function fromLrclib(t: {
  title: string;
  artist: string;
  album: string;
  duration_s: number;
}): Promise<string | null> {
  const headers = { 'User-Agent': 'Geet (https://listengeet.com)' };
  const get = async (url: string) => {
    try {
      const r = await fetch(url, { headers, signal: AbortSignal.timeout(6000) });
      return r.ok ? await r.json() : null;
    } catch {
      return null;
    }
  };
  const q = new URLSearchParams({ track_name: t.title, artist_name: t.artist });
  if (t.album) q.set('album_name', t.album);
  if (t.duration_s) q.set('duration', String(t.duration_s));
  let hit = await get(`https://lrclib.net/api/get?${q}`);
  if (!hit) {
    const list = await get(
      `https://lrclib.net/api/search?${new URLSearchParams({ track_name: t.title, artist_name: t.artist })}`,
    );
    hit = Array.isArray(list)
      ? (list.find((x: any) => x?.syncedLyrics) ?? list.find((x: any) => x?.plainLyrics) ?? null)
      : null;
  }
  const text = hit?.syncedLyrics || hit?.plainLyrics;
  return typeof text === 'string' && text.trim() ? text : null;
}

/** GET: lyrics for a track. Guests only get the first few lines. `?raw=1` (uploader/admin) returns the editable text. */
export const GET = handle<{ id: string }>(async (req, ctx) => {
  const { id } = await ctx.params;
  if (!z.string().uuid().safeParse(id).success) throw new HttpError(404, 'Track not found.');
  const { userId } = await auth();
  await rateLimit(policies.lyrics, userId ?? clientIp(req));
  const { data: t } = await db()
    .from('tracks')
    .select('id,title,artist,album,duration_s,uploader,status')
    .eq('id', id)
    .maybeSingle();
  if (!t || t.status !== 'ready') throw new HttpError(404, 'This track is no longer available.');

  let { data: row } = await db()
    .from('track_lyrics')
    .select('body,synced,source,updated_at')
    .eq('track_id', id)
    .maybeSingle();
  const stale =
    row && !row.body && row.source === 'lrclib' && Date.now() - Date.parse(row.updated_at) > RETRY_AFTER_MS;
  if ((!row || stale) && process.env.LYRICS_LRCLIB === '1' && t.artist.toLowerCase() !== 'unknown artist') {
    const found = await fromLrclib(t);
    const body = found ?? '';
    await db()
      .from('track_lyrics')
      .upsert({
        track_id: id,
        body,
        synced: looksSynced(body),
        source: 'lrclib',
        updated_at: new Date().toISOString(),
      });
    row = { body, synced: looksSynced(body), source: 'lrclib', updated_at: new Date().toISOString() };
  }

  if (req.nextUrl.searchParams.get('raw') === '1') {
    if (!userId || !(await canEdit(userId, t.uploader)))
      throw new HttpError(403, 'Only the uploader or an admin can edit lyrics.');
    return NextResponse.json({ body: row?.body ?? '' });
  }
  if (!row?.body)
    return NextResponse.json({ lyrics: null }, { headers: { 'Cache-Control': 'private, max-age=60' } });
  const parsed = parseLyrics(row.body);
  const guest = !userId;
  const lines = guest ? parsed.lines.slice(0, GUEST_LINES) : parsed.lines;
  return NextResponse.json(
    { lyrics: { lines, synced: parsed.synced, preview: guest, source: row.source } },
    { headers: { 'Cache-Control': 'private, max-age=300' } },
  );
});

/** PUT: save lyrics typed or pasted by the uploader/admin (plain text or LRC). An empty body removes them. */
export const PUT = handle<{ id: string }>(async (req, ctx) => {
  const userId = await requireUser();
  const { id } = await ctx.params;
  const { body } = z.object({ body: z.string().max(40_000) }).parse(await req.json());
  const { data: t } = await db().from('tracks').select('id,uploader').eq('id', id).maybeSingle();
  if (!t) throw new HttpError(404, 'Track not found.');
  if (!(await canEdit(userId, t.uploader)))
    throw new HttpError(403, 'Only the uploader or an admin can edit lyrics.');
  const text = body.replace(/\r/g, '').trim();
  if (!text) await db().from('track_lyrics').delete().eq('track_id', id);
  else
    await db()
      .from('track_lyrics')
      .upsert({
        track_id: id,
        body: text,
        synced: looksSynced(text),
        source: 'manual',
        updated_at: new Date().toISOString(),
      });
  return NextResponse.json({ ok: true });
});
