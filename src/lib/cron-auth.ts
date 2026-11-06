import { NextResponse } from 'next/server';

/** Shared-secret check for scheduled endpoints (Vercel cron sends `Authorization: Bearer $CRON_SECRET`). Returns a response to send back, or null if allowed. */
export function cronGuard(req: Request): NextResponse | null {
  const secret = process.env.CRON_SECRET;
  const given =
    req.headers.get('authorization')?.replace('Bearer ', '') ?? new URL(req.url).searchParams.get('key');
  return secret && given === secret ? null : NextResponse.json({ error: 'forbidden' }, { status: 403 });
}
