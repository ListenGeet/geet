'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { Upload, CheckCircle2, AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import { useApp, useToast } from '@/lib/app';
import { useLoad } from '@/lib/hooks';
import { api } from '@/lib/format';
import { TRACK_COLS, type Track } from '@/lib/types';
import { TrackList } from './TrackList';
import { Empty, Spinner } from './ui';
import { errMsg } from '@/lib/errors';

type Job = { id: string; name: string; state: 'uploading' | 'processing' | 'done' | 'error'; msg?: string };

/** Poll the server until the track is ready or failed. Gives up after 10 minutes (the server keeps retrying in the background). */
async function waitForTrack(trackId: string): Promise<void> {
  const until = Date.now() + 10 * 60_000;
  let delay = 1500;
  while (Date.now() < until) {
    await new Promise((r) => setTimeout(r, delay));
    delay = Math.min(5000, delay + 500);
    const { uploads } = await api<{ uploads: { status: string; error: string | null }[] }>(
      `/api/upload/status?ids=${trackId}`,
    ).catch(() => ({ uploads: [] }));
    const u = uploads[0];
    if (u?.status === 'ready') return;
    if (u?.status === 'failed') throw new Error(u.error ?? 'Processing failed.');
  }
  throw new Error('Still processing. It will appear in your uploads when it finishes.');
}

/** Admin-only: add songs to the catalogue. The server checks the role again, so hiding this for others is not the only protection. */
export default function UploadPanel() {
  const { sb, uid, ready, cfg, isAdmin } = useApp();
  const toast = useToast();
  const mine = useLoad(
    async () =>
      ((
        await sb
          .from('tracks')
          .select(TRACK_COLS)
          .eq('uploader', uid!)
          .neq('status', 'removed')
          .order('created_at', { ascending: false })
      ).data as Track[]) ?? [],
    [uid],
    ready && !!uid && isAdmin,
  );
  const [jobs, setJobs] = useState<Job[]>([]);
  const [terms, setTerms] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const patch = (id: string, j: Partial<Job>) =>
    setJobs((a) => a.map((x) => (x.id === id ? { ...x, ...j } : x)));
  if (!isAdmin) return <Empty title="Admins only" hint="Only Geet admins can add songs to the catalogue." />;

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    if (!terms) return toast('Tick the box to confirm you have the rights to upload.', 'error');
    const selected = Array.from(files, (file) => ({ file, id: crypto.randomUUID() }));
    setJobs((a) => [
      ...a,
      ...selected.map(({ file, id }) => ({ id, name: file.name, state: 'uploading' as const })),
    ]);
    let uploaded = 0;
    const waits: Promise<unknown>[] = [];
    for (const { file: f, id } of selected) {
      try {
        // 1) ask the server for a signed target, 2) send the file straight to storage (never through Vercel), 3) server transcodes.
        const { trackId, target } = await api<{ trackId: string; target: any }>('/api/upload/init', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: f.name, size: f.size, type: f.type, terms: true }),
        });
        if (target.provider === 'supabase') {
          const plain = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          );
          const { error } = await plain.storage
            .from(target.bucket)
            .uploadToSignedUrl(target.path, target.token, f, {
              contentType: f.type || 'application/octet-stream',
            });
          if (error) throw new Error('Upload failed. Check your connection and try again.');
        } else {
          const r = await fetch(target.url, { method: 'PUT', headers: target.headers, body: f });
          if (!r.ok) throw new Error('Upload failed. Check your connection and try again.');
        }
        patch(id, { state: 'processing' });
        // The server only queues the transcode now (202). Keep uploading the next file while this one converts.
        await api('/api/upload/complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ trackId }),
        });
        waits.push(
          waitForTrack(trackId).then(
            () => {
              patch(id, { state: 'done' });
              uploaded++;
            },
            (e: any) => patch(id, { state: 'error', msg: e.message }),
          ),
        );
      } catch (e: unknown) {
        patch(id, { state: 'error', msg: errMsg(e) });
      }
    }
    await Promise.allSettled(waits);
    mine.reload();
    toast(
      uploaded === selected.length
        ? `${uploaded} ${uploaded === 1 ? 'file' : 'files'} uploaded successfully.`
        : `${uploaded} of ${selected.length} files uploaded. Failed files are marked below.`,
      uploaded === selected.length ? 'ok' : 'error',
    );
  }

  return (
    <div>
      <section className="rounded-lg border border-dashed border-white/20 bg-plum p-5 mb-6">
        <div className="flex items-start justify-between gap-3 mb-1">
          <h2 className="text-xl font-bold">Upload songs</h2>
          <Link href="/admin" className="btn btn-ghost shrink-0">
            <ShieldCheck size={15} />
            Admin tools
          </Link>
        </div>
        <p className="text-sm text-dim mb-3">
          MP3, M4A, WAV, FLAC or OGG up to {cfg.maxUploadMb} MB each. We convert them for fast streaming and
          read the title, artist, cover and lyrics from the file.
        </p>
        <label className="flex items-start gap-3 text-sm mb-4 min-h-12">
          <input
            type="checkbox"
            className="mt-0.5 size-6 shrink-0 accent-[#E8B04A]"
            checked={terms}
            onChange={(e) => setTerms(e.target.checked)}
          />
          <span>
            I confirm I own these recordings or have permission to share them, and I agree that Geet may
            remove them if a rights holder complains.
          </span>
        </label>
        <input
          ref={input}
          type="file"
          accept="audio/*,.mp3,.m4a,.aac,.wav,.flac,.ogg,.opus"
          multiple
          hidden
          onChange={(e) => {
            upload(e.target.files);
            e.target.value = '';
          }}
        />
        <button className="btn btn-primary" onClick={() => input.current?.click()} disabled={!terms}>
          <Upload size={16} />
          Choose files
        </button>
        {jobs.length > 0 && (
          <ul className="mt-4 space-y-2 text-sm" aria-live="polite" aria-label="Upload progress">
            {jobs.map((j) => (
              <li key={j.id} className="flex items-center gap-2 min-h-12">
                {j.state === 'done' ? (
                  <CheckCircle2 size={16} className="text-mint shrink-0" />
                ) : j.state === 'error' ? (
                  <AlertCircle size={16} className="text-warn shrink-0" />
                ) : (
                  <Loader2 size={16} className="animate-spin text-dim shrink-0" />
                )}
                <span className="truncate flex-1">{j.name}</span>
                <span className="text-dim text-right">
                  {j.state === 'uploading'
                    ? 'Uploading'
                    : j.state === 'processing'
                      ? 'Converting'
                      : j.state === 'done'
                        ? 'Ready'
                        : j.msg}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {mine.loading ? (
        <Spinner />
      ) : !mine.data?.length ? (
        <Empty title="No uploads yet" hint="Choose files above. They appear here once converted." />
      ) : (
        <TrackList tracks={mine.data} onChanged={mine.reload} showStatus />
      )}
    </div>
  );
}
