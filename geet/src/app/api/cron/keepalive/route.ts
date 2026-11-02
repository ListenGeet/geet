import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase-admin';

/** Hosted keep-alive so the free Supabase project never pauses. Called daily by Vercel cron and a GitHub Action. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.get('authorization')?.replace('Bearer ', '') ?? new URL(req.url).searchParams.get('key');
  if (!secret || given !== secret) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const { error } = await db().from('profiles').select('id', { head: true, count: 'exact' }).limit(1);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, at: new Date().toISOString() });
}
