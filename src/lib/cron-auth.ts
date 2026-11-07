import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';

const forbidden = () => NextResponse.json({ error: 'forbidden' }, { status: 403 });

/** Constant-time string compare that does not leak the secret's length through timing. */
export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  const same = ab.length === bb.length;
  // Always compare equal-length buffers so the work done does not depend on the guess.
  return timingSafeEqual(same ? ab : bb, bb) && same;
}

/** Extracts the token from `Authorization: Bearer <token>` (header only: query strings end up in logs and history). */
export function bearerToken(req: Request): string | null {
  const m = /^Bearer\s+(.+)$/i.exec(req.headers.get('authorization') ?? '');
  return m ? m[1].trim() : null;
}

/** Shared-secret check for scheduled endpoints (Vercel cron sends `Authorization: Bearer $CRON_SECRET`). Returns a response to send back, or null if allowed. */
export function cronGuard(req: Request): NextResponse | null {
  const secret = process.env.CRON_SECRET;
  const given = bearerToken(req);
  return secret && given && safeEqual(given, secret) ? null : forbidden();
}
