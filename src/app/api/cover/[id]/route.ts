import { NextResponse } from 'next/server';
import { handle } from '@/lib/api';
import { db } from '@/lib/supabase-admin';
import { getStorage } from '@/lib/storage';

/** Redirects to a signed cover URL. Cached so thumbnails don't hit storage egress on every render. */
export const GET = handle<{ id: string }>(async (req, ctx) => {
  const { id } = await ctx.params;
  const playlist = req.nextUrl.searchParams.get('type') === 'playlist';
  const { data } = await db().from(playlist ? 'playlists' : 'tracks').select('cover_path').eq('id', id).maybeSingle();
  if (!data?.cover_path) return new NextResponse(null, { status: 404, headers: { 'Cache-Control': 'public, max-age=60' } });
  const url = await getStorage().signedRead(data.cover_path, 60 * 60 * 6);
  return NextResponse.redirect(url, { status: 302, headers: { 'Cache-Control': 'public, max-age=3600' } });
});
