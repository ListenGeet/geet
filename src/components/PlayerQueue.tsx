'use client';
import { X } from 'lucide-react';
import { Cover } from './ui';
import type { PlayerState } from './player-types';

export function Queue({ p }: { p: PlayerState }) {
  const row = (q: PlayerState['queue'][number], i: number) => {
    const active = i === p.index;
    return (
      <li
        key={q.id + i}
        className={`group flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors ${active ? 'bg-white/[.08]' : 'hover:bg-white/[.04]'}`}
      >
        <button
          className="flex items-center gap-3 flex-1 min-w-0 text-left"
          onClick={() => p.jumpTo(i)}
          aria-current={active ? 'true' : undefined}
        >
          <Cover id={q.id} has={!!q.cover_path} size={40} />
          <span className="min-w-0">
            <span
              className={`block truncate text-sm ${active ? 'text-accent2 font-semibold' : 'font-medium'}`}
            >
              {q.title}
            </span>
            <span className="block truncate text-xs text-dim">{q.artist}</span>
          </span>
        </button>
        {active ? (
          <span aria-hidden className="flex items-end gap-[2px] h-3.5 mr-2">
            {[0, 1, 2].map((b) => (
              <i
                key={b}
                className={`w-[3px] rounded-full bg-accent ${p.playing ? 'animate-pulse motion-reduce:animate-none' : ''}`}
                style={{
                  height: p.playing ? `${60 + ((b * 37) % 40)}%` : '40%',
                  animationDelay: `${b * 150}ms`,
                }}
              />
            ))}
          </span>
        ) : (
          <button
            className="grid place-items-center size-12 text-dim hover:text-mist md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition"
            aria-label={`Remove ${q.title} from queue`}
            onClick={() => p.removeFromQueue(i)}
          >
            <X size={16} />
          </button>
        )}
      </li>
    );
  };

  const nextIndex = p.index + 1;
  const next = p.queue[nextIndex];
  return (
    <section>
      <h3 className="text-[11px] uppercase tracking-widest text-dim mb-1.5 px-2">Up next</h3>
      {next ? <ol>{row(next, nextIndex)}</ol> : <p className="text-sm text-dim px-2 py-3">Nothing queued.</p>}
    </section>
  );
}
