'use client';
import { useRef, useState } from 'react';
import { Upload, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import { useApp, useToast } from '@/lib/app';
import { useLoad } from '@/lib/hooks';
import { api } from '@/lib/format';
import { TRACK_COLS, type Track } from '@/lib/types';
import { TrackList } from '@/components/TrackList';
import { Empty, PageTitle, Spinner } from '@/components/ui';

type Job = { name: string; state: 'uploading' | 'processing' | 'done' | 'error'; msg?: string };

export default function Library() {
  const { sb, uid, ready, cfg } = useApp();
  const toast = useToast();
  const mine = useLoad(async () => ((await sb.from('tracks').select(TRACK_COLS).eq('uploader', uid!).neq('status', 'removed').order('created_at', { ascending: false })).data as Track[]) ?? [], [uid], ready && !!uid);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [terms, setTerms] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const patch = (i: number, j: Partial<Job>) => setJobs((a) => a.map((x, k) => (k === i ? { ...x, ...j } : x)));

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    if (!terms) return toast('Tick the box to confirm you have the rights to upload.', 'error');
    const start = jobs.length;
    setJobs((a) => [...a, ...Array.from(files).map((f) => ({ name: f.name, state: 'uploading' as const }))]);
    for (let n = 0; n < files.length; n++) {
      const f = files[n], i = start + n;
      try {
        // 1) ask the server for a signed target, 2) send the file straight to storage (never through Vercel), 3) server transcodes.
        const { trackId, target } = await api<{ trackId: string; target: any }>('/api/upload/init', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ filename: f.name, size: f.size, type: f.type, terms: true }) });
        if (target.provider === 'supabase') {
          const plain = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
          const { error } = await plain.storage.from(target.bucket).uploadToSignedUrl(target.path, target.token, f, { contentType: f.type || 'application/octet-stream' });
          if (error) throw new Error('Upload failed. Check your connection and try again.');
        } else {
          const r = await fetch(target.url, { method: 'PUT', headers: target.headers, body: f });
          if (!r.ok) throw new Error('Upload failed. Check your connection and try again.');
        }
        patch(i, { state: 'processing' });
        await api('/api/upload/complete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trackId }) });
        patch(i, { state: 'done' }); mine.reload();
      } catch (e: any) { patch(i, { state: 'error', msg: e.message }); }
    }
  }

  return (
    <div>
      <PageTitle sub="Songs you uploaded. Everyone on Listengeet can find them.">Library</PageTitle>
      <section className="card p-5 mb-6">
        <h2 className="font-semibold mb-1">Upload songs</h2>
        <p className="text-sm text-dim mb-3">MP3, M4A, WAV, FLAC or OGG up to {cfg.maxUploadMb} MB each. We convert them for fast streaming and read the title, artist and cover from the file.</p>
        <label className="flex items-start gap-2 text-sm mb-4"><input type="checkbox" className="mt-1 accent-gold" checked={terms} onChange={(e) => setTerms(e.target.checked)} /><span>I confirm I own these recordings or have permission to share them, and I agree that Listengeet may remove them if a rights holder complains.</span></label>
        <input ref={input} type="file" accept="audio/*,.mp3,.m4a,.aac,.wav,.flac,.ogg,.opus" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
        <button className="btn btn-primary" onClick={() => input.current?.click()} disabled={!terms}><Upload size={16} />Choose files</button>
        {jobs.length > 0 && (
          <ul className="mt-4 space-y-2 text-sm">
            {jobs.map((j, i) => (
              <li key={i} className="flex items-center gap-2">
                {j.state === 'done' ? <CheckCircle2 size={16} className="text-mint" /> : j.state === 'error' ? <AlertCircle size={16} className="text-warn" /> : <Loader2 size={16} className="animate-spin text-dim" />}
                <span className="truncate flex-1">{j.name}</span>
                <span className="text-dim">{j.state === 'uploading' ? 'Uploading' : j.state === 'processing' ? 'Converting' : j.state === 'done' ? 'Ready' : j.msg}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {mine.loading ? <Spinner /> : !mine.data?.length ? <Empty title="No uploads yet" hint="Choose files above. They appear here once converted." /> : <TrackList tracks={mine.data} onChanged={mine.reload} showStatus />}
    </div>
  );
}
