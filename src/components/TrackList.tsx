'use client';
import { Play, Pause } from 'lucide-react';
import { usePlayer } from '@/lib/player';
import { fmtTime } from '@/lib/format';
import type { Track } from '@/lib/types';
import { Bars, Cover } from './ui';
import TrackMenu from './TrackMenu';

export function TrackRow({ t, list, i, onChanged, extra, showStatus }: { t: Track; list: Track[]; i: number; onChanged?: () => void; extra?: React.ReactNode; showStatus?: boolean }) {
  const p = usePlayer();
  const active = p.current?.id === t.id;
  return (
    <li className={`group flex items-center gap-3 pr-1 pl-2 py-2 rounded-xl transition-colors ${active ? 'bg-white/[.07]' : 'hover:bg-white/[.04]'}`}>
      <button onClick={() => (active ? p.toggle() : p.play(list, i))} className="relative shrink-0" aria-label={active && p.playing ? `Pause ${t.title}` : `Play ${t.title}`}>
        <Cover id={t.id} has={!!t.cover_path} size={48} />
        <span className="absolute inset-0 grid place-items-center rounded-[10px] bg-black/50 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 focus-visible:opacity-100">{active && p.playing ? <Pause size={20} fill="white" /> : <Play size={20} fill="white" />}</span>
      </button>
      <div className="min-w-0 flex-1">
        <p className={`truncate text-[15px] font-semibold ${active ? 'text-gold2' : ''}`}>{t.title}{showStatus && t.status !== 'ready' && <span className="ml-2 text-xs text-warn">{t.status}</span>}</p>
        <p className="truncate text-sm text-dim">{t.artist}{t.album ? ` · ${t.album}` : ''}</p>
      </div>
      {active && p.playing && <Bars />}
      <span className="hidden sm:block text-sm text-dim tabular-nums w-12 text-right">{fmtTime(t.duration_s)}</span>
      <TrackMenu track={t} onChanged={onChanged} extra={extra} />
    </li>
  );
}

export function TrackList({ tracks, onChanged, showStatus }: { tracks: Track[]; onChanged?: () => void; showStatus?: boolean }) {
  return <ul className="space-y-0.5">{tracks.map((t, i) => <TrackRow key={t.id} t={t} list={tracks} i={i} onChanged={onChanged} showStatus={showStatus} />)}</ul>;
}
