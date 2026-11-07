import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handle, HttpError, requireAdmin } from '@/lib/api';
import { db } from '@/lib/supabase-admin';
import { getStorage } from '@/lib/storage';
import { canonicalLanguage } from '@/lib/language';
import { forgetTrack } from '@/server/mediaCache';
import { logger } from '@/lib/logger';

/** Takedown: deletes files from storage, hides the track everywhere, removes it from playlists, resolves its reports. */
export const DELETE = handle<{ id: string }>(async (_req, ctx) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const { data: t } = await db().from('tracks').select('id,cover_path').eq('id', id).maybeSingle();
  if (!t) throw new HttpError(404, 'Track not found.');
  const { data: files } = await db().from('track_files').select('path').eq('track_id', id);
  const keys = [...(files ?? []).map((f) => f.path), ...(t.cover_path ? [t.cover_path] : [])];
  await getStorage().remove(keys);
  await db().from('track_files').delete().eq('track_id', id);
  await db().from('track_lyrics').delete().eq('track_id', id);
  await db().from('favorites').delete().eq('track_id', id);
  await db().from('playlist_tracks').delete().eq('track_id', id);
  await db().from('jam_queue').delete().eq('track_id', id);
  await db().from('tracks').update({ status: 'removed', cover_path: null }).eq('id', id);
  await db()
    .from('reports')
    .update({ status: 'resolved', handled_by: admin })
    .eq('track_id', id)
    .eq('status', 'open');
  forgetTrack(id); // this instance stops serving it immediately; other warm instances within 30 s
  logger.info('audit', { action: 'remove_track', admin, trackId: id });
  return NextResponse.json({ ok: true });
});

/** Set (or clear) the language of one song, or of every song by the same artist. Manual values are never overwritten by detection. */
export const PATCH = handle<{ id: string }>(async (req, ctx) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const body = z
    .object({ language: z.string().max(40).nullable(), wholeArtist: z.boolean().optional() })
    .parse(await req.json().catch(() => ({})));
  const lang = body.language === null ? null : canonicalLanguage(body.language);
  if (body.language !== null && !lang)
    throw new HttpError(400, 'Pick one of the languages Geet knows (for example Punjabi, Hindi or English).');
  const { data: t } = await db().from('tracks').select('id,artist').eq('id', id).maybeSingle();
  if (!t) throw new HttpError(404, 'Track not found.');
  const patch = {
    language: lang,
    language_source: lang ? 'manual' : null,
    language_checked_at: lang ? new Date().toISOString() : null,
  };
  const q = db().from('tracks').update(patch);
  const { data, error } = await (body.wholeArtist ? q.eq('artist', t.artist) : q.eq('id', id)).select('id');
  if (error) throw new Error(error.message);
  logger.info('audit', { action: 'set_language', admin, language: lang ?? null, tracks: data?.length ?? 0 });
  return NextResponse.json({ ok: true, updated: data?.length ?? 0 });
});
