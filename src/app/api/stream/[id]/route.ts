import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { handle, HttpError, bump } from '@/lib/api';
import { db } from '@/lib/supabase-admin';
import { getStorage } from '@/lib/storage';
import { limits } from '@/lib/env';

/**
 * Returns a short-lived signed URL. The server decides which file:
 * guests ALWAYS get the ~40 s preview file; signed-in users get the full file.
 * `count=1` marks a real play (counts toward the daily limit); preloads omit it.
 */
export const GET = handle<{ id: string }>(async (req, ctx) => {
  const { id } = await ctx.params;
  const { userId } = await auth();
  const { data: t } = await db().from('tracks').select('id,status').eq('id', id).maybeSingle();
  if (!t || t.status !== 'ready') throw new HttpError(404, 'This track is no longer available.');

  const kind = userId ? 'full' : 'preview';
  const count = req.nextUrl.searchParams.get('count') === '1';
  if (userId && count) {
    if (!(await bump(userId, 'full_plays', limits.dailyFullPlays)))
      throw new HttpError(429, `You've reached today's limit of ${limits.dailyFullPlays} full plays. It resets at midnight IST.`);
    await db().rpc('inc_plays', { t: id });
  }
  const { data: f } = await db().from('track_files').select('path').eq('track_id', id).eq('kind', kind).maybeSingle();
  if (!f) throw new HttpError(404, 'Audio file is missing for this track.');
  const url = await getStorage().signedRead(f.path, 60 * 60 * 2);
  return NextResponse.json({ url, kind }, { headers: { 'Cache-Control': 'private, no-store' } });
});
