'use client';
import { Play, Pause } from 'lucide-react';
import { usePlayer } from '@/lib/player';
import { fmtTime } from '@/lib/format';
import type { Track } from '@/lib/types';
import { Bars, Cover } from './ui';
import TrackMenu from './TrackMenu';
import FavButton from './FavButton';

/** One song row. Tapping the song plays it and opens the song window (banner + playback controls). */
export function TrackRow({
  t,
  list,
  i,
  onChanged,
  extra,
  showStatus,
  meta,
}: {
  t: Track;
  list: Track[];
  i: number;
  onChanged?: () => void;
  extra?: React.ReactNode;
  showStatus?: boolean;
  meta?: string;
}) {
  const p = usePlayer();
  const active = p.current?.id === t.id;
  const open = () => {
    if (!active) p.play(list, i);
    p.openPlayer();
  };
  return (
    <li
      className={`group flex items-center gap-1 sm:gap-2 pr-0.5 pl-2 min-h-14 rounded-lg cv-auto transition-colors ${active ? 'bg-white/[.1]' : 'hover:bg-white/[.07]'}`}
    >
      <button onClick={open} className="flex items-center gap-3 min-w-0 flex-1 min-h-14 text-left">
        <span className="sr-only">Play </span>
        <span className="relative shrink-0">
          <Cover id={t.id} has={!!t.cover_path} size={48} />
          <span className="absolute inset-0 grid place-items-center rounded bg-black/60 opacity-0 group-hover:opacity-100 focus-visible:opacity-100">
            {active && p.playing ? <Pause size={20} fill="white" /> : <Play size={20} fill="white" />}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-[15px] font-semibold ${active ? 'text-accent' : ''}`}>
            {t.title}
            {showStatus && t.status !== 'ready' && <span className="ml-2 text-xs text-warn">{t.status}</span>}
          </span>
          <span className="block truncate text-sm text-dim">
            {t.artist}
            {t.album ? ` · ${t.album}` : ''}
          </span>
        </span>
      </button>
      {active && p.playing && <Bars />}
      <span className="hidden sm:block text-sm text-dim tabular-nums w-14 text-right shrink-0">
        {meta ?? fmtTime(t.duration_s)}
      </span>
      <FavButton trackId={t.id} size={22} />
      <TrackMenu track={t} onChanged={onChanged} extra={extra} />
    </li>
  );
}

export function TrackList({
  tracks,
  onChanged,
  showStatus,
}: {
  tracks: Track[];
  onChanged?: () => void;
  showStatus?: boolean;
}) {
  return (
    <ul className="space-y-0.5">
      {tracks.map((t, i) => (
        <TrackRow key={t.id} t={t} list={tracks} i={i} onChanged={onChanged} showStatus={showStatus} />
      ))}
    </ul>
  );
}
