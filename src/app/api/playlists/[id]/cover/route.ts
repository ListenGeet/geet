import { NextResponse } from 'next/server';
import { handle, HttpError, requireUser } from '@/lib/api';
import { db } from '@/lib/supabase-admin';
import { getStorage } from '@/lib/storage';
import { thumbnail } from '@/lib/media';

export const runtime = 'nodejs';

export const POST = handle<{ id: string }>(async (req, ctx) => {
  const uid = await requireUser();
  const { id } = await ctx.params;
  const { data: pl } = await db().from('playlists').select('id,owner').eq('id', id).maybeSingle();
  if (!pl || pl.owner !== uid) throw new HttpError(404, 'Playlist not found.');
  const file = (await req.formData()).get('file');
  if (!(file instanceof File) || !file.type.startsWith('image/')) throw new HttpError(400, 'Choose an image file.');
  if (file.size > 4 * 1024 * 1024) throw new HttpError(413, 'Cover images must be under 4 MB.');
  const thumb = await thumbnail(Buffer.from(await file.arrayBuffer()));
  const key = `playlist-covers/${id}.jpg`;
  await getStorage().put(key, thumb, 'image/jpeg');
  await db().from('playlists').update({ cover_path: key }).eq('id', id);
  return NextResponse.json({ ok: true });
});
