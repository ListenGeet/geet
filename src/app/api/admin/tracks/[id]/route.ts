import { NextResponse } from 'next/server';
import { handle, HttpError, requireAdmin } from '@/lib/api';
import { db } from '@/lib/supabase-admin';
import { getStorage } from '@/lib/storage';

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
  await db().from('reports').update({ status: 'resolved', handled_by: admin }).eq('track_id', id).eq('status', 'open');
  console.info(`[audit] admin ${admin} removed track ${id}`);
  return NextResponse.json({ ok: true });
});
