import { timingSafeEqual } from 'node:crypto';
import { ok } from '@/lib/http';

export function cronAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get('authorization') ?? '');
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export function cronDenied(request: Request): Response | null {
  return cronAuthorized(request)
    ? null
    : Response.json(
        { error: 'unauthorized' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } },
      );
}

export { ok };
