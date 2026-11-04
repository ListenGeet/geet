'use client';
import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useApp } from '@/lib/app';
import { useQuery } from '@/lib/query';
import { similarTo } from '@/lib/recs';
import { Cover } from './ui';
import { TrackRow } from './TrackList';
import type { PlayerState } from './player-types';

export function Queue({ p }: { p: PlayerState }) {
  const cur = useRef<HTMLLIElement>(null);
  const previousIndex = useRef(p.index);
  useEffect(() => {
    if (previousIndex.current === p.index) return;
    previousIndex.current = p.index;
    cur.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [p.index]);

  const row = (q: PlayerState['queue'][number], i: number) => {
    const active = i === p.index;
    return (
      <li key={q.id + i} ref={active ? cur : undefined}
        className={`group flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors ${active ? 'bg-white/[.08]' : 'hover:bg-white/[.04]'}`}>
        <button className="flex items-center gap-3 flex-1 min-w-0 text-left" onClick={() => p.jumpTo(i)} aria-current={active ? 'true' : undefined}>
          <Cover id={q.id} has={!!q.cover_path} size={40} />
          <span className="min-w-0">
            <span className={`block truncate text-sm ${active ? 'text-accent2 font-semibold' : 'font-medium'}`}>{q.title}</span>
            <span className="block truncate text-xs text-dim">{q.artist}</span>
          </span>
        </button>
        {active ? (
          <span aria-hidden className="flex items-end gap-[2px] h-3.5 mr-2">
            {[0, 1, 2].map((b) => (
              <i key={b} className={`w-[3px] rounded-full bg-accent ${p.playing ? 'animate-pulse motion-reduce:animate-none' : ''}`}
                style={{ height: p.playing ? `${60 + ((b * 37) % 40)}%` : '40%', animationDelay: `${b * 150}ms` }} />
            ))}
          </span>
        ) : (
          <button className="grid place-items-center size-12 text-dim hover:text-mist md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition"
            aria-label={`Remove ${q.title} from queue`} onClick={() => p.removeFromQueue(i)}><X size={16} /></button>
        )}
      </li>
    );
  };

  const { signedIn } = useApp();
  const autoStart = p.autoFrom !== null ? Math.max(p.autoFrom, p.index + 1) : p.queue.length;
  const manualCount = Math.max(0, autoStart - (p.index + 1));
  const autoCount = p.queue.length - autoStart;
  return (
    <div className="space-y-4">
      <section>
        <h3 className="text-[11px] uppercase tracking-widest text-dim mb-1.5 px-2">Now playing</h3>
        <ol>{row(p.queue[p.index], p.index)}</ol>
      </section>
      <section>
        <h3 className="text-[11px] uppercase tracking-widest text-dim mb-1.5 px-2">Up next · {manualCount}</h3>
        {manualCount > 0 ? (
          <ol className="space-y-0.5">{p.queue.map((q, i) => (i > p.index && i < autoStart ? row(q, i) : null))}</ol>
        ) : autoCount === 0 ? (
          <p className="text-sm text-dim px-2 py-3">Nothing queued. {p.autoplay ? 'Similar songs will play when this ends.' : p.repeat === 'off' ? 'Turn on Autoplay or repeat to keep it going.' : ''}</p>
        ) : null}
      </section>
      {signedIn && <section>
        <div className="flex items-center justify-between gap-2 mb-1.5 px-2">
          <h3 className="text-[11px] uppercase tracking-widest text-dim">Autoplay{autoCount > 0 ? ` · similar songs · ${autoCount}` : ''}</h3>
          <button role="switch" aria-checked={p.autoplay} onClick={() => p.setAutoplay(!p.autoplay)} aria-label="Autoplay similar songs when the queue ends"
            className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${p.autoplay ? 'bg-accent' : 'bg-white/15'}`}>
            <span className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-all ${p.autoplay ? 'left-[18px]' : 'left-0.5'}`} />
          </button>
        </div>
        {autoCount > 0 && <ol className="space-y-0.5">{p.queue.map((q, i) => (i >= autoStart ? row(q, i) : null))}</ol>}
      </section>}
      {p.index > 0 && (
        <section>
          <h3 className="text-[11px] uppercase tracking-widest text-dim mb-1.5 px-2">Played</h3>
          <ol className="space-y-0.5 opacity-60">{p.queue.map((q, i) => (i < p.index ? row(q, i) : null))}</ol>
        </section>
      )}
    </div>
  );
}

export function Similar({ p }: { p: PlayerState }) {
  const t = p.current;
  const res = useQuery(t ? `similar:${t.id}` : null, () => similarTo(t!.id, [], 15), { staleMs: 10 * 60_000 });
  const list = res.data ?? [];
  if (res.loading && !res.data) return <p className="text-sm text-dim px-2 py-3">Finding songs that fit…</p>;
  if (res.error || !list.length) return <p className="text-sm text-dim px-2 py-3">No similar songs yet. As more people listen, this fills up.</p>;
  return (
    <section>
      <h3 className="text-[11px] uppercase tracking-widest text-dim mb-1.5 px-2">Similar to {t?.title}</h3>
      <ul className="space-y-0.5">{list.map((s, i) => <TrackRow key={s.id} t={s} list={list} i={i} />)}</ul>
    </section>
  );
}