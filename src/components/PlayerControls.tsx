'use client';
import { useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Loader2,
  Volume2,
  Volume1,
  VolumeX,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import { fmtTime } from '@/lib/format';
import type { PlayerState } from './player-types';

const fill = (v: number, min: number, max: number) =>
  ({ '--p': `${((v - min) / (max - min || 1)) * 100}%` }) as CSSProperties;

const buzz = (ms = 8) => {
  try {
    navigator.vibrate?.(ms);
  } catch {}
};

export function Controls({ p, big = false }: { p: PlayerState; big?: boolean }) {
  const side = big ? 'p-3.5' : 'p-3';
  const skipBy = (d: number) => {
    buzz();
    p.seek(Math.max(0, Math.min(p.duration || 0, p.position + d)));
  };
  return (
    <div
      className={`flex items-center ${big ? 'w-full max-w-sm justify-between sm:gap-2' : 'gap-1 sm:gap-3'}`}
    >
      <button
        onClick={p.toggleShuffle}
        aria-pressed={p.shuffle}
        aria-label={`Shuffle ${p.shuffle ? 'on' : 'off'}`}
        className={`${side} rounded-full transition-colors hover:text-mist ${p.shuffle ? 'text-accent' : 'text-dim'} ${big ? '' : 'hidden sm:block'}`}
      >
        <Shuffle size={big ? 20 : 18} />
      </button>

      {big && (
        <button
          onClick={() => skipBy(-10)}
          aria-label="Back 10 seconds"
          className={`${side} rounded-full text-dim hover:text-mist transition-colors relative`}
        >
          <RotateCcw size={24} />
          <span className="absolute inset-0 grid place-items-center text-[8px] font-bold pt-0.5">10</span>
        </button>
      )}

      <button
        onClick={p.prev}
        aria-label="Previous"
        className={`${side} rounded-full text-mist/90 hover:text-white active:scale-90 transition`}
      >
        <SkipBack size={big ? 26 : 20} fill="currentColor" />
      </button>

      <button
        onClick={() => {
          buzz(12);
          p.toggle();
        }}
        aria-label={p.playing ? 'Pause' : 'Play'}
        className={`grid place-items-center rounded-full bg-mist text-ink transition active:scale-95 hover:bg-white shrink-0
          ${big ? 'size-16' : 'size-12'}`}
      >
        {p.loading ? (
          <Loader2 className="animate-spin motion-reduce:animate-none" size={big ? 28 : 18} />
        ) : p.playing ? (
          <Pause size={big ? 30 : 20} fill="currentColor" />
        ) : (
          <Play size={big ? 30 : 20} fill="currentColor" className="ml-0.5" />
        )}
      </button>

      <button
        onClick={p.next}
        aria-label="Next"
        className={`${side} rounded-full text-mist/90 hover:text-white active:scale-90 transition`}
      >
        <SkipForward size={big ? 26 : 20} fill="currentColor" />
      </button>

      {big && (
        <button
          onClick={() => skipBy(10)}
          aria-label="Forward 10 seconds"
          className={`${side} rounded-full text-dim hover:text-mist transition-colors relative`}
        >
          <RotateCw size={24} />
          <span className="absolute inset-0 grid place-items-center text-[8px] font-bold pt-0.5">10</span>
        </button>
      )}

      <button
        onClick={p.cycleRepeat}
        aria-label={`Repeat ${p.repeat}`}
        className={`${side} rounded-full transition-colors hover:text-mist ${p.repeat !== 'off' ? 'text-accent' : 'text-dim'} ${big ? '' : 'hidden sm:block'}`}
      >
        {p.repeat === 'one' ? <Repeat1 size={big ? 20 : 18} /> : <Repeat size={big ? 20 : 18} />}
      </button>
    </div>
  );
}

export function VolumeControl({ p, className = '' }: { p: PlayerState; className?: string }) {
  const lastVol = useRef(0.8);
  const muted = p.volume === 0;
  const Icon = muted ? VolumeX : p.volume < 0.5 ? Volume1 : Volume2;
  const toggleMute = () => {
    if (muted) p.setVolume(lastVol.current || 0.8);
    else {
      lastVol.current = p.volume;
      p.setVolume(0);
    }
  };
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button
        onClick={toggleMute}
        aria-label={muted ? 'Unmute' : 'Mute'}
        aria-pressed={muted}
        className="p-3 rounded-full text-dim hover:text-mist transition-colors shrink-0"
      >
        <Icon size={20} />
      </button>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={p.volume}
        style={fill(p.volume, 0, 1)}
        onChange={(e) => p.setVolume(Number(e.target.value))}
        aria-label="Volume"
        aria-valuetext={`${Math.round(p.volume * 100)}%`}
        className="flex-1 min-w-0"
      />
      <span className="w-9 text-right text-xs tabular-nums text-dim shrink-0">
        {Math.round(p.volume * 100)}%
      </span>
    </div>
  );
}

export function MiniSeek({ p }: { p: PlayerState }) {
  const [scrub, setScrub] = useState<number | null>(null);
  const max = p.duration || 1;
  const value = Math.min(scrub ?? p.position, max);
  const pct = (value / max) * 100;
  const commit = () => {
    if (scrub !== null) {
      p.seek(scrub);
      setScrub(null);
    }
  };

  return (
    <div className="group relative h-3 cursor-pointer touch-none">
      <div
        className={`absolute inset-x-0 top-0 bg-white/10 transition-[height] ${scrub !== null ? 'h-1.5' : 'h-[3px] group-hover:h-1.5'}`}
      >
        <div
          className={`h-full bg-accent shadow-[0_0_10px_rgba(232,176,74,.7)] rounded-r-full ${scrub !== null ? '' : 'transition-[width] duration-300 ease-linear'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute left-0 top-[1.5px] z-10 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,.8)]"
        style={{ left: `${pct}%` }}
      />
      <input
        type="range"
        min={0}
        max={max}
        step={0.5}
        value={value}
        onChange={(e) => setScrub(Number(e.target.value))}
        onPointerUp={commit}
        onTouchEnd={commit}
        onKeyUp={commit}
        onBlur={commit}
        aria-label="Seek"
        aria-valuetext={`${fmtTime(value)} of ${fmtTime(max)}`}
        className="absolute inset-0 w-full h-full m-0 opacity-0 cursor-pointer"
      />
    </div>
  );
}

export function SeekBar({ p }: { p: PlayerState }) {
  const [scrub, setScrub] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(false);
  const max = p.duration || 1;
  const value = Math.min(scrub ?? p.position, max);
  const commit = () => {
    if (scrub !== null) {
      p.seek(scrub);
      setScrub(null);
    }
  };

  return (
    <div className="mt-6">
      <div className="relative">
        {scrub !== null && (
          <div
            className="absolute -top-9 -translate-x-1/2 rounded-lg bg-mist text-ink text-xs font-semibold tabular-nums px-2 py-1 shadow-lift pointer-events-none"
            style={{ left: `clamp(24px, ${(value / max) * 100}%, calc(100% - 24px))` }}
          >
            {fmtTime(value)}
          </div>
        )}
        <input
          type="range"
          min={0}
          max={max}
          step={0.5}
          value={value}
          style={fill(value, 0, max)}
          onChange={(e) => setScrub(Number(e.target.value))}
          onPointerUp={commit}
          onKeyUp={commit}
          onBlur={commit}
          onTouchEnd={commit}
          aria-label="Seek"
          aria-valuetext={`${fmtTime(value)} of ${fmtTime(max)}`}
          className="w-full"
        />
      </div>
      <div className="flex justify-between text-xs text-dim tabular-nums -mt-0.5">
        <span>{fmtTime(value)}</span>
        <button
          onClick={() => setRemaining((r) => !r)}
          aria-label="Toggle remaining time"
          className="hover:text-mist transition-colors"
        >
          {remaining ? `-${fmtTime(Math.max(0, max - value))}` : fmtTime(p.duration)}
        </button>
      </div>
    </div>
  );
}
