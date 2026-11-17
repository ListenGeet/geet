/**
 * Upload/transcode job queue (table `upload_jobs`).
 *
 * Why a queue: transcoding takes seconds to minutes and must not be tied to one HTTP request. A request that is
 * cut off (phone loses signal, function times out) used to leave a track stuck on "processing" forever.
 * Now: upload/complete only ENQUEUES. Workers claim jobs atomically (FOR UPDATE SKIP LOCKED) with a lease; a worker
 * that dies simply lets its lease expire and another worker retries with exponential backoff, up to `max_attempts`.
 *
 * Who runs workers (all free-tier friendly, no always-on server):
 *   1. upload/complete   -> after(): starts the first job right after the response is sent.
 *   2. upload/status     -> every poll from the open upload page nudges a worker if a job is due or its lease expired.
 *   3. /api/jobs/run     -> daily Vercel cron (+ optional GitHub Action) sweeps anything left over.
 * More workers are always safe: claiming is atomic.
 */
import { db } from './supabase-admin';
import { getStorage } from './storage';
import { processAudio } from '@/server/transcode';
import { looksSynced } from './lyrics';
import { logger } from './logger';
import { errMsg } from './errors';

export type UploadJob = {
  id: string;
  track_id: string;
  uploader: string;
  status: 'queued' | 'running' | 'done' | 'failed';
  attempts: number;
  max_attempts: number;
  run_after: string;
  locked_until: string | null;
  last_error: string | null;
};

/** 30 s, 60 s, 2 min, 4 min ... capped at 15 min. `attempt` is the number of attempts already made (>= 1). */
export const backoffMs = (attempt: number) => Math.min(15 * 60_000, 30_000 * 2 ** Math.max(0, attempt - 1));

export async function enqueueUpload(trackId: string, uploader: string): Promise<void> {
  // Unique on track_id: enqueueing twice (double click, client retry) is a no-op.
  const { error } = await db()
    .from('upload_jobs')
    .upsert({ track_id: trackId, uploader }, { onConflict: 'track_id', ignoreDuplicates: true });
  if (error) throw new Error(error.message);
}

export async function claimJob(leaseS = 330): Promise<UploadJob | null> {
  const { data, error } = await db().rpc('claim_upload_job', { p_lease_s: leaseS });
  if (error) throw new Error(error.message);
  const row = (Array.isArray(data) ? data[0] : data) as UploadJob | undefined;
  return row ?? null;
}

/** True when a worker would find something to do: a due queued job, or a running job whose lease has expired. */
export async function hasRunnableJob(): Promise<boolean> {
  const nowIso = new Date().toISOString();
  const { count } = await db()
    .from('upload_jobs')
    .select('id', { count: 'exact', head: true })
    .or(`and(status.eq.queued,run_after.lte.${nowIso}),and(status.eq.running,locked_until.lt.${nowIso})`);
  return (count ?? 0) > 0;
}

export async function runHousekeeping(): Promise<Record<string, number>> {
  const { data, error } = await db().rpc('geet_housekeeping');
  if (error) throw new Error(error.message);
  return (data as Record<string, number> | null) ?? {};
}

async function runOne(job: UploadJob): Promise<void> {
  const { data: t } = await db()
    .from('tracks')
    .select('id,uploader,title,status')
    .eq('id', job.track_id)
    .maybeSingle();
  if (!t || t.status === 'removed') {
    await db().from('upload_jobs').update({ status: 'done', locked_until: null }).eq('id', job.id);
    return;
  }
  if (job.status === 'failed') return; // the claim already gave up on it (attempts exhausted)

  const st = getStorage();
  const incoming = `incoming/${job.uploader}/${job.track_id}`;
  try {
    const raw = await st.get(incoming);
    const p = await processAudio(raw, t.title);
    const fullKey = `tracks/${job.track_id}/full.m4a`,
      prevKey = `tracks/${job.track_id}/preview.m4a`;
    await st.put(fullKey, p.full, 'audio/mp4');
    await st.put(prevKey, p.preview, 'audio/mp4');
    let coverKey: string | null = null;
    if (p.cover) {
      coverKey = `covers/${job.track_id}.jpg`;
      await st.put(coverKey, p.cover, 'image/jpeg');
    }
    await db()
      .from('track_files')
      .upsert(
        [
          { track_id: job.track_id, kind: 'full', path: fullKey, bytes: p.full.length, codec: 'aac' },
          { track_id: job.track_id, kind: 'preview', path: prevKey, bytes: p.preview.length, codec: 'aac' },
        ],
        { onConflict: 'track_id,kind' },
      );
    const { error } = await db()
      .from('tracks')
      .update({
        title: p.title || t.title,
        artist: p.artist || 'Unknown artist',
        album: p.album || '',
        duration_s: p.durationS,
        cover_path: coverKey,
        status: 'ready',
      })
      .eq('id', job.track_id);
    if (error) throw new Error(error.message);
    if (p.lyrics)
      await db()
        .from('track_lyrics')
        .upsert({ track_id: job.track_id, body: p.lyrics, synced: looksSynced(p.lyrics), source: 'file' });
    await db()
      .from('upload_jobs')
      .update({ status: 'done', locked_until: null, last_error: null, updated_at: new Date().toISOString() })
      .eq('id', job.id);
    await st.remove([incoming]).catch(() => {});
  } catch (e: unknown) {
    logger.error('upload job attempt failed', e, {
      attempt: job.attempts,
      maxAttempts: job.max_attempts,
      trackId: job.track_id,
    });
    const final = job.attempts >= job.max_attempts;
    await db()
      .from('upload_jobs')
      .update({
        status: final ? 'failed' : 'queued',
        locked_until: null,
        last_error: errMsg(e, String(e)).slice(0, 500),
        run_after: new Date(Date.now() + backoffMs(job.attempts)).toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', job.id);
    if (final) {
      await db().from('tracks').update({ status: 'failed' }).eq('id', job.track_id);
      await st.remove([incoming]).catch(() => {});
    }
  }
}

/**
 * Work through jobs until none are runnable, `maxJobs` is reached, or the time budget is spent.
 * `jobBudgetMs` is how long one job may need; we do not START a job we could not finish inside the function limit.
 */
export async function drainJobs(
  opts: { maxJobs?: number; budgetMs?: number; jobBudgetMs?: number } = {},
): Promise<{ processed: number }> {
  const { maxJobs = 5, budgetMs = 240_000, jobBudgetMs = 90_000 } = opts;
  const t0 = Date.now();
  let processed = 0;
  while (processed < maxJobs && Date.now() - t0 + jobBudgetMs < budgetMs) {
    const job = await claimJob();
    if (!job) break;
    await runOne(job);
    processed++;
  }
  return { processed };
}
