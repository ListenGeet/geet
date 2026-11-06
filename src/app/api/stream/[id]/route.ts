import { NextResponse, after } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { handle, HttpError, bump } from '@/lib/api';
import { db } from '@/lib/supabase-admin';
import { limits } from '@/lib/env';
import { rateLimit, policies, clientIp } from '@/lib/ratelimit';
import { loadTrackAudio, signedAudioUrl, recordEgress } from '@/server/mediaCache';

/**
 * Returns a signed URL. The server decides which file:
 * guests ALWAYS get the ~40 s preview file; signed-in users get the full file.
 * `count=1` marks a real play (counts toward the daily limit and egress estimate); preloads omit it.
 *
 * Order matters: burst limit -> cached track lookup -> daily quota (database) -> cached signed URL.
 * The expensive parts (database, signing) are skipped whenever a cache or a limit can answer first.
 */
export const GET = handle<{ id: string }>(async (req, ctx) => {
  const { id } = await ctx.params;
  const { userId } = await auth();
  if (userId) await rateLimit(policies.streamUser, userId);
  else await rateLimit(policies.streamGuest, clientIp(req));

  const t = await loadTrackAudio(id);
  if (!t || t.status !== 'ready') throw new HttpError(404, 'This track is no longer available.');

  const kind = userId ? 'full' : 'preview';
  const count = req.nextUrl.searchParams.get('count') === '1';
  if (userId && count) {
    if (!(await bump(userId, 'full_plays', limits.dailyFullPlays)))
      throw new HttpError(
        429,
        `You've reached today's limit of ${limits.dailyFullPlays} full plays. It resets at midnight IST.`,
      );
    after(() => {
      void Promise.resolve(db().rpc('inc_plays', { t: id })).catch(() => {});
    });
  }
  const f = t.files.find((x) => x.kind === kind);
  if (!f) throw new HttpError(404, 'Audio file is missing for this track.');
  const url = await signedAudioUrl(f.path);
  if (count || !userId) after(() => recordEgress(kind, Number(f.bytes)));
  return NextResponse.json({ url, kind }, { headers: { 'Cache-Control': 'private, no-store' } });
});
