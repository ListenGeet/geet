import { ok } from '@/lib/http';
import { secretMatches } from '@/lib/auth';

export function cronAuthorized(request: Request): boolean {
  return secretMatches(request, process.env.CRON_SECRET);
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
