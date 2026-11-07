import { NextResponse, after } from 'next/server';
import { z } from 'zod';
import { logger } from '@/lib/logger';
import { handle, requireAdmin } from '@/lib/api';
import { db } from '@/lib/supabase-admin';
import { drainJobs, hasRunnableJob } from '@/lib/jobs';
import { rateLimit, policies } from '@/lib/ratelimit';

export const maxDuration = 300;
export const runtime = 'nodejs';

/**
 * Progress for a set of uploads (?ids=a,b,c, max 25). Doubles as a heartbeat: if a job is due or its worker died,
 * this poll starts a worker, so uploads finish even when the first worker was lost and no cron is due.
 */
export const GET = handle(async (req) => {
  const uid = await requireAdmin();
  await rateLimit(policies.uploadStatus, uid);
  const ids = z
    .array(z.string().uuid())
    .min(1)
    .max(25)
    .parse((req.nextUrl.searchParams.get('ids') ?? '').split(',').filter(Boolean));
  const [{ data: tracks }, { data: jobs }] = await Promise.all([
    db().from('tracks').select('id,status').in('id', ids).eq('uploader', uid),
    db()
      .from('upload_jobs')
      .select('track_id,status,attempts,max_attempts,last_error,run_after')
      .in('track_id', ids)
      .eq('uploader', uid),
  ]);
  const jobBy = new Map((jobs ?? []).map((j) => [j.track_id as string, j]));
  const out = (tracks ?? []).map((t) => {
    const j = jobBy.get(t.id as string);
    return {
      trackId: t.id,
      status: t.status as string,
      attempts: j?.attempts ?? 0,
      retrying: j?.status === 'queued' && (j?.attempts ?? 0) > 0,
      error:
        t.status === 'failed'
          ? 'We couldn’t read that audio file. Try another format such as MP3, M4A or WAV.'
          : null,
    };
  });
  if (out.some((o) => o.status === 'processing')) {
    after(async () => {
      if (await hasRunnableJob())
        await drainJobs({ maxJobs: 1 }).catch((e) =>
          logger.error('upload worker failed', e, { where: 'upload/status' }),
        );
    });
  }
  return NextResponse.json({ uploads: out }, { headers: { 'Cache-Control': 'private, no-store' } });
});
