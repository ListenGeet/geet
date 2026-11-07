import { NextResponse } from 'next/server';
import { cronGuard } from '@/lib/cron-auth';
import { drainJobs, runHousekeeping } from '@/lib/jobs';

export const maxDuration = 300;
export const runtime = 'nodejs';

/** Sweeper: finishes any upload job that was queued, or whose worker died. Safe to call as often as you like. */
export async function GET(req: Request) {
  const denied = cronGuard(req);
  if (denied) return denied;
  const r = await drainJobs({ maxJobs: 10 });
  const housekeeping = await runHousekeeping();
  return NextResponse.json({ ok: true, ...r, housekeeping, at: new Date().toISOString() });
}
