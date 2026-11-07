'use client';
import { useState } from 'react';
import { Trash2, Check, X } from 'lucide-react';
import { useApp, useToast } from '@/lib/app';
import { useLoad } from '@/lib/hooks';
import { api, fmtBytes, timeAgo } from '@/lib/format';
import type { Promo, Track } from '@/lib/types';
import { Empty, PageTitle, Spinner, useConfirm } from '@/components/ui';
import { errMsg } from '@/lib/errors';

type Report = {
  id: string;
  reason: string;
  status: string;
  created_at: string;
  track: Track | null;
  reporter: string;
};
type LangStats = { total: number; tagged: number; by: Record<string, number> };
type Usage = {
  provider: string;
  usedBytes: number;
  freeBytes: number;
  tracks: number;
  users: number;
  egress?: { monthBytes: number; monthlyFreeBytes: number; available: boolean };
  uploadQueue?: { queued: number; running: number; failed: number };
};

export default function Admin() {
  const { sb, me, ready } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const isAdmin = me?.role === 'admin';
  const reports = useLoad(
    async () =>
      (
        await sb
          .from('reports')
          .select('id,reason,status,created_at,reporter,track:tracks(id,title,artist,status,uploader)')
          .eq('status', 'open')
          .order('created_at')
      ).data as any[] as Report[],
    [me?.id],
    ready && isAdmin,
  );
  const usage = useLoad(() => api<Usage>('/api/admin/usage'), [me?.id], ready && isAdmin);
  const langs = useLoad(() => api<LangStats>('/api/admin/languages'), [me?.id], ready && isAdmin);
  const [detecting, setDetecting] = useState(false);
  const promos = useLoad(
    async () =>
      ((await sb.from('promos').select('*').order('starts_at', { ascending: false })).data as Promo[]) ?? [],
    [me?.id],
    ready && isAdmin,
  );
  const [f, setF] = useState({ title: '', image_url: '', link_url: '' });

  if (!ready || (!me && ready)) return <Spinner />;
  if (!isAdmin)
    return (
      <Empty
        title="Admins only"
        hint="Ask a maintainer to add your email to ADMIN_EMAILS or set your role in the database."
      />
    );

  const takedown = async (r: Report) => {
    if (
      !r.track ||
      !(await confirm({
        title: `Remove “${r.track.title}”?`,
        body: 'Its audio files are deleted and it disappears from every playlist.',
        confirmLabel: 'Remove song',
        danger: true,
      }))
    )
      return;
    try {
      await api(`/api/admin/tracks/${r.track.id}`, { method: 'DELETE' });
      toast('Track removed', 'ok');
      reports.reload();
      usage.reload();
    } catch (e: unknown) {
      toast(errMsg(e), 'error');
    }
  };
  const dismiss = async (r: Report) => {
    await sb.from('reports').update({ status: 'dismissed', handled_by: me!.id }).eq('id', r.id);
    reports.reload();
  };
  async function addPromo() {
    if (!f.title.trim() || !/^https:\/\//.test(f.image_url))
      return toast('Add a title and an https image URL.', 'error');
    const { error } = await sb.from('promos').insert({ ...f, created_by: me!.id });
    if (error) return toast(error.message, 'error');
    setF({ title: '', image_url: '', link_url: '' });
    promos.reload();
  }
  async function detectLanguages() {
    setDetecting(true);
    try {
      const r = await api<{
        scanned: number;
        script: number;
        lyrics: number;
        inherited: number;
        ai: number;
        unresolved: number;
        aiSkipped?: string;
      }>('/api/admin/languages', { method: 'POST' });
      toast(
        r.scanned
          ? `Checked ${r.scanned} songs: ${r.script + r.lyrics + r.inherited + r.ai} tagged, ${r.unresolved} unknown.${r.aiSkipped ? ` (${r.aiSkipped})` : ''}`
          : 'Every song already has a language.',
        r.aiSkipped ? 'info' : 'ok',
      );
      langs.reload();
    } catch (e: unknown) {
      toast(errMsg(e), 'error');
    } finally {
      setDetecting(false);
    }
  }
  const pct = usage.data ? Math.min(100, (usage.data.usedBytes / usage.data.freeBytes) * 100) : 0;

  return (
    <div className="space-y-8">
      <PageTitle>Admin</PageTitle>
      <section>
        <h2 className="text-xl font-bold mb-3">Storage</h2>
        {usage.data ? (
          <div className="card p-4">
            <div className="flex justify-between text-sm mb-2">
              <span>
                {fmtBytes(usage.data.usedBytes)} of {fmtBytes(usage.data.freeBytes)} free on{' '}
                {usage.data.provider}
              </span>
              <span className="text-dim">
                {usage.data.tracks} songs · {usage.data.users} users
              </span>
            </div>
            <div className="h-2 rounded-full bg-line overflow-hidden">
              <div className={`h-full ${pct > 85 ? 'bg-warn' : 'bg-mint'}`} style={{ width: `${pct}%` }} />
            </div>
            {pct > 85 && (
              <p className="text-sm text-warn mt-2">
                Storage is almost full. Follow the “full storage” steps in docs/RUNBOOK.md.
              </p>
            )}
            {usage.data.egress?.available &&
              (() => {
                const e = usage.data.egress!;
                const ep = Math.min(100, (e.monthBytes / Math.max(1, e.monthlyFreeBytes)) * 100);
                return (
                  <div className="mt-4">
                    <div className="flex justify-between text-sm mb-2">
                      <span>~{fmtBytes(e.monthBytes)} downloaded this month</span>
                      <span className="text-dim">free allowance ~{fmtBytes(e.monthlyFreeBytes)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-line overflow-hidden">
                      <div
                        className={`h-full ${ep > 80 ? 'bg-warn' : 'bg-mint'}`}
                        style={{ width: `${ep}%` }}
                      />
                    </div>
                    <p className="text-xs text-dim mt-2">
                      An estimate: song sizes are counted each time a play or preview starts.
                      {ep > 80 ? ' Close to the limit; see the “bandwidth” steps in docs/RUNBOOK.md.' : ''}
                    </p>
                  </div>
                );
              })()}
            {usage.data.uploadQueue &&
              usage.data.uploadQueue.queued + usage.data.uploadQueue.running + usage.data.uploadQueue.failed >
                0 && (
                <p className="text-sm text-dim mt-3">
                  Upload queue: {usage.data.uploadQueue.running} processing · {usage.data.uploadQueue.queued}{' '}
                  waiting · {usage.data.uploadQueue.failed} failed
                </p>
              )}
          </div>
        ) : (
          <Spinner />
        )}
      </section>
      <section>
        <h2 className="text-xl font-bold mb-3">Song languages</h2>
        <div className="card p-4 space-y-3">
          {langs.data ? (
            <p className="text-sm">
              {langs.data.tagged} of {langs.data.total} songs have a language.{' '}
              <span className="text-dim">
                {Object.entries(langs.data.by)
                  .sort((a, b) => b[1] - a[1])
                  .map(([l, n]) => `${l} ${n}`)
                  .join(' · ')}
              </span>
            </p>
          ) : (
            <Spinner />
          )}
          <p className="text-xs text-dim">
            Used to match the language people pick when they sign up. It runs daily by itself; run it now
            after adding songs.
          </p>
          <button className="btn btn-ghost" onClick={detectLanguages} disabled={detecting}>
            {detecting ? 'Detecting…' : 'Detect languages now'}
          </button>
        </div>
      </section>
      <section>
        <h2 className="text-xl font-bold mb-3">Open reports</h2>
        {reports.loading ? (
          <Spinner />
        ) : !reports.data?.length ? (
          <p className="text-sm text-dim">No open reports.</p>
        ) : (
          <ul className="space-y-2">
            {reports.data.map((r) => (
              <li key={r.id} className="card p-3 flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium truncate">
                    {r.track?.title ?? 'Removed track'}{' '}
                    <span className="text-dim font-normal text-sm">· {r.track?.artist}</span>
                  </p>
                  <p className="text-sm text-dim">
                    {r.reason} · {timeAgo(r.created_at)}
                  </p>
                </div>
                <button className="btn btn-danger" onClick={() => takedown(r)}>
                  <Trash2 size={15} />
                  Remove
                </button>
                <button className="btn btn-ghost" onClick={() => dismiss(r)}>
                  <X size={15} />
                  Dismiss
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="text-xl font-bold mb-3">Promo banners</h2>
        <div className="card p-4 space-y-2 mb-3 max-w-xl">
          <input
            className="field"
            placeholder="Title"
            value={f.title}
            onChange={(e) => setF({ ...f, title: e.target.value })}
          />
          <input
            className="field"
            placeholder="Image URL (https)"
            value={f.image_url}
            onChange={(e) => setF({ ...f, image_url: e.target.value })}
          />
          <input
            className="field"
            placeholder="Link URL (optional)"
            value={f.link_url}
            onChange={(e) => setF({ ...f, link_url: e.target.value })}
          />
          <button className="btn btn-primary" onClick={addPromo}>
            Add banner
          </button>
        </div>
        <ul className="space-y-1">
          {promos.data?.map((p) => (
            <li key={p.id} className="flex items-center justify-between text-sm px-2 min-h-12">
              <span className={p.active ? '' : 'text-dim line-through'}>{p.title}</span>
              <span className="flex gap-1">
                <button
                  className="btn btn-ghost"
                  onClick={async () => {
                    await sb.from('promos').update({ active: !p.active }).eq('id', p.id);
                    promos.reload();
                  }}
                >
                  {p.active ? 'Hide' : 'Show'}
                </button>
                <button
                  className="btn btn-ghost"
                  aria-label="Delete banner"
                  onClick={async () => {
                    await sb.from('promos').delete().eq('id', p.id);
                    promos.reload();
                  }}
                >
                  <Check size={14} className="hidden" />
                  <Trash2 size={14} />
                </button>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
