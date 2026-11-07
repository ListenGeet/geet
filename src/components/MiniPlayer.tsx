'use client';

import { useRef } from 'react';
import { MonitorSmartphone, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react';
import { fmtTime } from '@/lib/format';
import { Cover } from './ui';
import { useRemote } from './Remote';
import FavButton from './FavButton';
import { Controls, MiniSeek, VolumeControl } from './PlayerControls';
import type { PlayerState } from './player-types';

const ICON_BTN =
  'grid place-items-center size-11 rounded-full text-dim hover:text-mist hover:bg-white/10 active:scale-95 transition shrink-0';

type RemoteState = ReturnType<typeof useRemote>;

function RemoteStrip({ remote }: { remote: RemoteState }) {
  const controller = remote.controller;
  if (!controller) return null;
  const playing = !!remote.status?.playing;
  return (
    <div className="mx-auto mb-1.5 flex max-w-3xl items-center gap-1 rounded-xl border border-mint/20 bg-plum2 py-1 pl-3.5 pr-1 text-sm shadow-lift md:max-w-none">
      <MonitorSmartphone size={16} className="shrink-0 text-mint" />
      <span className="ml-1.5 flex-1 truncate">
        <span className="text-dim">Playing on </span>
        {controller.deviceName}
        {remote.status ? <span className="text-dim"> · {remote.status.title}</span> : null}
      </span>
      <button
        className={ICON_BTN}
        aria-label="Previous on remote"
        onClick={() => controller.send({ action: 'prev' })}
      >
        <SkipBack size={16} />
      </button>
      <button
        className={ICON_BTN}
        aria-label={playing ? 'Pause remote' : 'Resume remote'}
        onClick={() => controller.send({ action: playing ? 'pause' : 'resume' })}
      >
        {playing ? <Pause size={16} /> : <Play size={16} />}
      </button>
      <button
        className={ICON_BTN}
        aria-label="Next on remote"
        onClick={() => controller.send({ action: 'next' })}
      >
        <SkipForward size={16} />
      </button>
      <button className={ICON_BTN} aria-label="Disconnect from remote" onClick={remote.disconnect}>
        <X size={16} />
      </button>
    </div>
  );
}

export default function MiniPlayer({
  p,
  track,
  remote,
  onHide,
}: {
  p: PlayerState;
  track: NonNullable<PlayerState['current']>;
  remote: RemoteState;
  onHide?: () => void;
}) {
  const startY = useRef<number | null>(null);
  const subtitle = p.previewOnly ? 'Preview · sign in for the full song' : track.artist;
  return (
    <>
      <RemoteStrip remote={remote} />
      <div
        onTouchStart={(e) => {
          startY.current = e.touches[0].clientY;
        }}
        onTouchEnd={(e) => {
          if (startY.current !== null && startY.current - e.changedTouches[0].clientY > 40) p.openPlayer();
          startY.current = null;
        }}
        className="mx-auto overflow-hidden rounded-xl bg-plum2/95 shadow-[0_8px_24px_-8px_rgba(0,0,0,.8)] backdrop-blur-xl md:mx-0 md:max-w-none md:rounded-none md:border-t md:border-white/10 md:bg-black/95 md:shadow-none"
      >
        <MiniSeek p={p} />
        <div className="flex items-center gap-1.5 py-2 pl-2.5 pr-1.5 sm:gap-2 md:px-6">
          <button
            className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-mint"
            onClick={p.openPlayer}
            aria-haspopup="dialog"
          >
            <span className="sr-only">Open player: </span>
            <Cover id={track.id} has={!!track.cover_path} size={48} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{track.title}</span>
              <span className="block truncate text-xs text-dim">{subtitle}</span>
            </span>
          </button>
          <FavButton trackId={track.id} size={18} className="hidden sm:grid" />
          <Controls p={p} />
          <span className="hidden w-24 text-right text-xs tabular-nums text-dim md:block">
            {fmtTime(p.position)} / {fmtTime(p.duration)}
          </span>
          <VolumeControl p={p} className="hidden w-36 md:flex lg:w-44" />
          {onHide && (
            <button
              onClick={onHide}
              aria-label="Close player bar"
              title="Close player bar"
              className={ICON_BTN}
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>
    </>
  );
}
