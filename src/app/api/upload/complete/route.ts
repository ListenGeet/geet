import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handle, HttpError, requireAdmin } from '@/lib/api';
import { db } from '@/lib/supabase-admin';
import { getStorage } from '@/lib/storage';
import { processAudio } from '@/lib/media';
import { TRACK_COLS } from '@/lib/types';
import { looksSynced } from '@/lib/lyrics';

export const maxDuration = 300;
export const runtime = 'nodejs';

export const POST = handle(async (req) => {
  const uid = await requireAdmin();
  const { trackId } = z.object({ trackId: z.string().uuid() }).parse(await req.json());
  const { data: t } = await db().from('tracks').select('id,uploader,title,status').eq('id', trackId).single();
  if (!t || t.uploader !== uid) throw new HttpError(404, 'Upload not found.');
  if (t.status !== 'processing') throw new HttpError(409, 'This upload was already processed.');

  const st = getStorage();
  const incoming = `incoming/${uid}/${trackId}`;
  try {
    const raw = await st.get(incoming);
    const p = await processAudio(raw, t.title);
    const fullKey = `tracks/${trackId}/full.m4a`, prevKey = `tracks/${trackId}/preview.m4a`;
    await st.put(fullKey, p.full, 'audio/mp4');
    await st.put(prevKey, p.preview, 'audio/mp4');
    let coverKey: string | null = null;
    if (p.cover) { coverKey = `covers/${trackId}.jpg`; await st.put(coverKey, p.cover, 'image/jpeg'); }
    await db().from('track_files').upsert([
      { track_id: trackId, kind: 'full', path: fullKey, bytes: p.full.length, codec: 'aac' },
      { track_id: trackId, kind: 'preview', path: prevKey, bytes: p.preview.length, codec: 'aac' },
    ], { onConflict: 'track_id,kind' });
    const { data, error } = await db().from('tracks').update({
      title: p.title || t.title, artist: p.artist || 'Unknown artist', album: p.album || '',
      duration_s: p.durationS, cover_path: coverKey, status: 'ready',
    }).eq('id', trackId).select(TRACK_COLS).single();
    if (error) throw new Error(error.message);
    if (p.lyrics) await db().from('track_lyrics').upsert({ track_id: trackId, body: p.lyrics, synced: looksSynced(p.lyrics), source: 'file' });
    await st.remove([incoming]).catch(() => {});
    return NextResponse.json(data);
  } catch (e) {
    await db().from('tracks').update({ status: 'failed' }).eq('id', trackId);
    await st.remove([incoming]).catch(() => {});
    console.error('[upload/complete]', e);
    throw new HttpError(422, "We couldn't read that audio file. Try another format such as MP3, M4A or WAV.");
  }
});
