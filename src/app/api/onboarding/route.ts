import { NextResponse } from 'next/server';
import { z } from 'zod';
import { logger } from '@/lib/logger';
import { handle, HttpError, requireUser, ensureProfile } from '@/lib/api';
import { db } from '@/lib/supabase-admin';

const Body = z.object({
  language: z.string().trim().max(40).nullable().optional(),
  artists: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
  skip: z.boolean().optional(),
});

/** First-run setup: remember the preferred language and favourite artists, then mark the account as onboarded. */
export const POST = handle(async (req) => {
  const uid = await requireUser();
  await ensureProfile(uid);
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) throw new HttpError(400, 'Pick a language and up to 30 artists.');
  const { language, artists, skip } = parsed.data;
  const patch = skip
    ? { onboarded: true }
    : { onboarded: true, language: language || null, favorite_artists: [...new Set(artists)] };
  const { data, error } = await db().from('profiles').update(patch).eq('id', uid).select('*').single();
  if (error) {
    logger.error('onboarding save failed', new Error(error.message));
    throw new HttpError(
      503,
      'Setup is not finished on the server yet. Run supabase/migrations/002_features.sql, then try again.',
    );
  }
  return NextResponse.json(data);
});
