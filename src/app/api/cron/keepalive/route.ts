import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase-admin';
import { tagLanguages } from '@/lib/language';

export const maxDuration = 60;

/** Hosted keep-alive so the free Supabase project never pauses. Called daily by Vercel cron and a GitHub Action. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.get('authorization')?.replace('Bearer ', '') ?? new URL(req.url).searchParams.get('key');
  if (!secret || given !== secret) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const { error } = await db().from('profiles').select('id', { head: true, count: 'exact' }).limit(1);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  // Daily housekeeping for recommendations: detect the language of songs that have none (cheap, idempotent, never fails the ping).
  const languages = await tagLanguages({ maxArtists: 30, budgetMs: 40_000 }).catch((e) => { console.error('[languages]', e.message); return null; });
  return NextResponse.json({ ok: true, at: new Date().toISOString(), languages });
}
