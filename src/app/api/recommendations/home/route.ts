import { NextResponse } from 'next/server';
import { handle, HttpError, requireUser, ensureProfile } from '@/lib/api';
import { rateLimit, policies } from '@/lib/ratelimit';
import { homeRecs } from '@/server/recommend';
import { logger } from '@/lib/logger';
import { errMsg } from '@/lib/errors';

export const maxDuration = 30;

/** Home page shelves for the signed-in person: Made for you, Because you played X, and today's Daily Mix. */
export const GET = handle(async () => {
  const uid = await requireUser();
  await rateLimit(policies.recs, uid);
  await ensureProfile(uid); // the scoring reads the onboarding language and artists from the profile
  try {
    return NextResponse.json(await homeRecs(uid), { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (e: unknown) {
    if (/recommend_for_user|similar_tracks|play_history|kind|does not exist|schema cache/i.test(errMsg(e))) {
      logger.error('recommendations not set up', e);
      throw new HttpError(
        503,
        'Recommendations are not set up on the server yet. Run supabase/migrations/003_recommendations.sql, then try again.',
      );
    }
    throw e;
  }
});
