import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase-admin';
import { tagLanguages } from '@/lib/language';
import { cronGuard } from '@/lib/cron-auth';
import { logger } from '@/lib/logger';

export const maxDuration = 60;

/** Hosted keep-alive so the free Supabase project never pauses. Called daily by Vercel cron and a GitHub Action. */
export async function GET(req: Request) {
  const denied = cronGuard(req);
  if (denied) return denied;
  const { error } = await db().from('profiles').select('id', { head: true, count: 'exact' }).limit(1);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  // Housekeeping: expired rate-limit windows (keeps the table tiny).
  const gc = await Promise.resolve(db().rpc('rate_limits_gc'))
    .then((r) => r.data ?? null)
    .catch(() => null);
  // Daily housekeeping for recommendations: detect the language of songs that have none (cheap, idempotent, never fails the ping).
  const languages = await tagLanguages({ maxArtists: 30, budgetMs: 40_000 }).catch((e) => {
    logger.error('language tagging failed', e);
    return null;
  });
  return NextResponse.json({ ok: true, at: new Date().toISOString(), rateLimitsPruned: gc, languages });
}
