'use client';
import type { CSSProperties } from 'react';
import { EQ_PRESETS } from '@/lib/player';
import type { PlayerState } from './player-types';

const buzz = (ms = 8) => {
  try {
    navigator.vibrate?.(ms);
  } catch {}
};

export function Sound({ p }: { p: PlayerState }) {
  const dirty = p.eq.low !== 0 || p.eq.mid !== 0 || p.eq.high !== 0;

  return (
    <div className="space-y-5">
      {!p.eqAvailable && (
        <p className="text-sm text-warn">
          The equalizer isn’t available for this audio source on your browser.
        </p>
      )}

      <div className={p.eqAvailable ? '' : 'opacity-50 pointer-events-none'}>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-[11px] uppercase tracking-widest text-dim">Equalizer</h3>
          {dirty && (
            <button
              onClick={() => p.setEq({ low: 0, mid: 0, high: 0 })}
              className="text-xs text-dim hover:text-mist transition-colors"
            >
              Reset
            </button>
          )}
        </div>
        <div className="flex gap-2 overflow-x-auto max-w-full pb-2 snap-x [scrollbar-width:none] overscroll-x-contain">
          {Object.keys(EQ_PRESETS).map((n) => (
            <button
              key={n}
              onClick={() => {
                buzz();
                p.setEq({ preset: n });
              }}
              aria-pressed={p.eq.preset === n}
              className={`btn shrink-0 snap-start ${p.eq.preset === n ? 'btn-primary' : 'btn-ghost'}`}
            >
              {n}
            </button>
          ))}
        </div>
        <div className="mt-3 space-y-4">
          {(
            [
              ['low', 'Bass'],
              ['mid', 'Voice'],
              ['high', 'Treble'],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className="block text-sm">
              <span className="flex justify-between text-dim">
                <span>{label}</span>
                <span className="tabular-nums">
                  {p.eq[k] > 0 ? '+' : ''}
                  {p.eq[k]} dB
                </span>
              </span>
              <input
                type="range"
                min={-12}
                max={12}
                step={1}
                value={p.eq[k]}
                style={{ '--p': `${((p.eq[k] + 12) / 24) * 100}%` } as CSSProperties}
                disabled={!p.eqAvailable}
                onChange={(e) => p.setEq({ [k]: Number(e.target.value) })}
                className="w-full"
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
