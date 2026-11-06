import { NextResponse } from 'next/server';
import { handle } from '@/lib/api';
import { rateLimit, policies, clientIp } from '@/lib/ratelimit';
import { coverPathFor, signedCoverUrl } from '@/server/mediaCache';

/**
 * Redirects to a signed cover URL. Public and CDN-cacheable: covers are the same for everyone, and a CDN hit costs
 * no function time, no database read and no storage egress. The signed URL outlives the CDN window (3 d vs 1 h + 24 h stale).
 */
const CACHE = 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400';
export const GET = handle<{ id: string }>(async (req, ctx) => {
  await rateLimit(policies.cover, clientIp(req));
  const { id } = await ctx.params;
  const playlist = req.nextUrl.searchParams.get('type') === 'playlist';
  const path = await coverPathFor(playlist ? 'playlists' : 'tracks', id);
  if (!path)
    return new NextResponse(null, {
      status: 404,
      headers: { 'Cache-Control': 'public, max-age=60, s-maxage=60' },
    });
  return NextResponse.redirect(await signedCoverUrl(path), {
    status: 302,
    headers: { 'Cache-Control': CACHE },
  });
});
