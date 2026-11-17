'use client';
import { Trash2 } from 'lucide-react';
import { useApp, useToast } from '@/lib/app';
import { invalidate, setQueryData, useQuery } from '@/lib/query';
import { clockTime, dayLabel, historyRows } from '@/lib/library';
import { clearHistory } from '@/features/library/api';
import { TrackRow } from './TrackList';
import { Empty, Spinner, useConfirm } from './ui';

/** Everything you played, newest first, grouped by day. */
export default function HistoryPanel() {
  const { sb, uid, ready } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const res = useQuery(uid ? `history:full:${uid}` : null, () => historyRows(sb, uid!), {
    staleMs: 60_000,
    enabled: ready,
  });
  const rows = res.data ?? [];
  async function clear() {
    if (
      !(await confirm({
        title: 'Clear your listening history?',
        body: 'This removes every song from your history. It can’t be undone.',
        confirmLabel: 'Clear history',
        danger: true,
      }))
    )
      return;
    const { error } = await clearHistory(sb, uid!);
    if (error) return toast('Couldn’t clear your history.', 'error');
    try {
      localStorage.removeItem('lg_cache_hist');
    } catch {}
    setQueryData(`history:full:${uid}`, []);
    invalidate('history:home:', { refetch: false });
  }
  if (res.loading && !res.data) return <Spinner />;
  if (res.error)
    return (
      <Empty
        title="Couldn’t load history"
        hint={res.error}
        action={
          <button className="btn btn-ghost" onClick={res.reload}>
            Try again
          </button>
        }
      />
    );
  if (!rows.length)
    return <Empty title="Nothing played yet" hint="Songs you listen to show up here, newest first." />;
  const tracks = rows.map((r) => r.track!);
  const groups: { label: string; items: number[] }[] = [];
  rows.forEach((r, i) => {
    const label = dayLabel(r.played_at);
    const g = groups[groups.length - 1];
    if (g && g.label === label) g.items.push(i);
    else groups.push({ label, items: [i] });
  });
  return (
    <div>
      <div className="flex justify-end mb-2">
        <button className="btn btn-ghost" onClick={clear}>
          <Trash2 size={15} />
          Clear history
        </button>
      </div>
      {groups.map((g) => (
        <section key={g.label + g.items[0]} className="mb-5" aria-label={g.label}>
          <h3 className="text-lg font-bold text-white mb-1 px-2">{g.label}</h3>
          <ul className="space-y-0.5">
            {g.items.map((i) => (
              <TrackRow
                key={rows[i].id}
                t={tracks[i]}
                list={tracks}
                i={i}
                meta={clockTime(rows[i].played_at)}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
