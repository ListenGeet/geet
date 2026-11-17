import { NextResponse, after } from 'next/server';
import { z } from 'zod';
import { logger } from '@/lib/logger';
import { handle, HttpError, requireAdmin } from '@/lib/api';
import { db } from '@/lib/supabase-admin';
import { enqueueUpload, drainJobs } from '@/lib/jobs';

// after() runs inside this function's time limit, so give it the full 300 s for the first transcode.
export const maxDuration = 300;
export const runtime = 'nodejs';

/**
 * Step 3 of an upload. Does NOT transcode inside the request any more: it records the job and returns 202 at once.
 * The client polls /api/upload/status. See src/lib/jobs.ts for how the work gets done and retried.
 */
export const POST = handle(async (req) => {
  const uid = await requireAdmin();
  const { trackId } = z.object({ trackId: z.string().uuid() }).parse(await req.json());
  const { data: t } = await db().from('tracks').select('id,uploader,status').eq('id', trackId).maybeSingle();
  if (!t || t.uploader !== uid) throw new HttpError(404, 'Upload not found.');
  if (t.status === 'ready') return NextResponse.json({ trackId, status: 'ready' });
  if (t.status !== 'processing') throw new HttpError(409, 'This upload was already processed.');
  await enqueueUpload(trackId, uid);
  after(() =>
    drainJobs({ maxJobs: 1 }).catch((e) =>
      logger.error('upload worker failed', e, { where: 'upload/complete' }),
    ),
  );
  return NextResponse.json({ trackId, status: 'queued' }, { status: 202 });
});
