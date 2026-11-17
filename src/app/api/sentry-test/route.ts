import { cronGuard } from '@/lib/cron-auth';

export const dynamic = 'force-dynamic';

/** Throws on purpose so you can confirm an error reaches Sentry and the alert fires. Same Bearer secret as the cron routes. */
export async function GET(req: Request) {
  const denied = cronGuard(req);
  if (denied) return denied;
  throw new Error(`Sentry test error ${new Date().toISOString()}`);
}
