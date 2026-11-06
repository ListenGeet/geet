import { NextResponse } from 'next/server';
import { handle, requireAdmin } from '@/lib/api';
import { db } from '@/lib/supabase-admin';
import { tagLanguages } from '@/lib/language';
import { logger } from '@/lib/logger';

export const maxDuration = 60;

/** How many songs have a language, and the split by language. */
export const GET = handle(async () => {
  await requireAdmin();
  const { data, error } = await db().from('tracks').select('language').eq('status', 'ready').limit(5000);
  if (error) throw new Error(error.message);
  const by: Record<string, number> = {};
  let tagged = 0;
  for (const r of (data ?? []) as { language: string | null }[]) {
    if (r.language) {
      tagged++;
      by[r.language] = (by[r.language] ?? 0) + 1;
    }
  }
  return NextResponse.json({ total: data?.length ?? 0, tagged, by });
});

/** Detect languages now for songs that have none (it also runs daily with the keep-alive job). */
export const POST = handle(async () => {
  const admin = await requireAdmin();
  const result = await tagLanguages({ maxArtists: 60, budgetMs: 50_000 });
  logger.info('audit', { action: 'language_detection', admin, result });
  return NextResponse.json(result);
});
