'use client';
import { useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Repeat1, ChevronDown, ListMusic, SlidersHorizontal, X, Loader2, MonitorSmartphone, Volume2 } from 'lucide-react';
import { usePlayer, EQ_PRESETS } from '@/lib/player';
import { fmtTime } from '@/lib/format';
import { Cover, coverHue } from './ui';
import type { CSSProperties } from 'react';
import { useRemote } from './Remote';

const fill = (v: number, min: number, max: number) => ({ '--p': `${((v - min) / (max - min || 1)) * 100}%` }) as CSSProperties;

export default function PlayerBar() {
  const p = usePlayer();
  const remote = useRemote();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'queue' | 'eq'>('queue');
  const t = p.current;
  if (!t && !remote.controller) return null;
  const pct = p.duration ? Math.min(100, (p.position / p.duration) * 100) : 0;

  const Controls = ({ big = false }: { big?: boolean }) => (
    <div className="flex items-center gap-1 sm:gap-3">
      <button onClick={p.toggleShuffle} aria-pressed={p.shuffle} aria-label="Shuffle" className={`p-2 rounded-full transition-colors hover:text-mist ${p.shuffle ? 'text-gold' : 'text-dim'} ${big ? '' : 'hidden sm:block'}`}><Shuffle size={18} /></button>
      <button onClick={p.prev} aria-label="Previous" className="p-2 rounded-full text-mist/90 hover:text-white transition-colors"><SkipBack size={big ? 26 : 20} fill="currentColor" /></button>
      <button onClick={p.toggle} aria-label={p.playing ? 'Pause' : 'Play'} className={`grid place-items-center rounded-full bg-mist text-ink transition active:scale-95 hover:bg-white ${big ? 'size-[68px] shadow-[0_14px_36px_-10px_rgba(255,255,255,.35)]' : 'size-10'}`}>
        {p.loading ? <Loader2 className="animate-spin" size={big ? 26 : 18} /> : p.playing ? <Pause size={big ? 28 : 20} fill="currentColor" /> : <Play size={big ? 28 : 20} fill="currentColor" className="ml-0.5" />}
      </button>
      <button onClick={p.next} aria-label="Next" className="p-2 rounded-full text-mist/90 hover:text-white transition-colors"><SkipForward size={big ? 26 : 20} fill="currentColor" /></button>
      <button onClick={p.cycleRepeat} aria-label={`Repeat ${p.repeat}`} className={`p-2 rounded-full transition-colors hover:text-mist ${p.repeat !== 'off' ? 'text-gold' : 'text-dim'} ${big ? '' : 'hidden sm:block'}`}>{p.repeat === 'one' ? <Repeat1 size={18} /> : <Repeat size={18} />}</button>
    </div>
  );

  return (
    <>
      {/* Mini bar */}
      <div className="fixed inset-x-0 bottom-[calc(58px+var(--safe-b))] md:bottom-0 md:left-64 z-40 px-2 md:px-0">
        {remote.controller && (
          <div className="mx-auto max-w-3xl mb-1 rounded-2xl bg-plum2/90 backdrop-blur-xl border border-white/10 px-3.5 py-2.5 text-sm flex items-center gap-2 shadow-lift">
            <MonitorSmartphone size={16} className="text-mint shrink-0" />
            <span className="truncate flex-1">Controlling {remote.controller.deviceName}{remote.status ? ` · ${remote.status.title}` : ''}</span>
            <button className="p-1" aria-label="Previous on remote" onClick={() => remote.controller!.send({ action: 'prev' })}><SkipBack size={16} /></button>
            <button className="p-1" aria-label={remote.status?.playing ? 'Pause remote' : 'Resume remote'} onClick={() => remote.controller!.send({ action: remote.status?.playing ? 'pause' : 'resume' })}>{remote.status?.playing ? <Pause size={16} /> : <Play size={16} />}</button>
            <button className="p-1" aria-label="Next on remote" onClick={() => remote.controller!.send({ action: 'next' })}><SkipForward size={16} /></button>
            <button className="p-1 text-dim" aria-label="Disconnect" onClick={remote.disconnect}><X size={16} /></button>
          </div>
        )}
        {t && (
          <div className="mx-auto max-w-3xl md:max-w-none md:mx-0 rounded-2xl md:rounded-none bg-plum/85 backdrop-blur-2xl border md:border-0 md:border-t border-white/10 shadow-[0_20px_50px_-12px_rgba(0,0,0,.8)] md:shadow-none overflow-hidden">
            <div className="h-[3px] bg-white/10"><div className="h-full bg-gold shadow-[0_0_10px_rgba(232,176,74,.7)] rounded-r-full" style={{ width: `${pct}%` }} /></div>
            <div className="flex items-center gap-3 p-2.5 md:px-6">
              <button className="flex items-center gap-3 min-w-0 flex-1 text-left" onClick={() => setOpen(true)} aria-label="Open player">
                <Cover id={t.id} has={!!t.cover_path} size={44} />
                <span className="min-w-0"><span className="block truncate text-sm font-semibold">{t.title}</span><span className="block truncate text-xs text-dim">{p.previewOnly ? 'Preview · sign in for the full song' : t.artist}</span></span>
              </button>
              <Controls />
              <span className="hidden md:block text-xs tabular-nums text-dim w-24 text-right">{fmtTime(p.position)} / {fmtTime(p.duration)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Full player */}
      {open && t && (
        <div className="fixed inset-0 z-50 bg-ink overflow-y-auto pb-[var(--safe-b)] animate-sheet" role="dialog" aria-modal="true" aria-label="Now playing">
          {/* Ambient light taken from the cover's hue */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[70vh]" style={{ background: `radial-gradient(70% 60% at 50% 0%, hsl(${coverHue(t.id)} 60% 42% / .45), transparent 70%)` }} />
          <div className="relative mx-auto max-w-md px-6 py-5 min-h-dvh flex flex-col">
            <div className="flex justify-between items-center">
              <button onClick={() => setOpen(false)} aria-label="Close player" className="grid place-items-center size-10 -ml-2 rounded-full hover:bg-white/10 transition"><ChevronDown size={26} /></button>
              <div className="flex gap-1 rounded-full bg-black/30 p-1 ring-1 ring-white/10 backdrop-blur">
                <button onClick={() => setTab('queue')} aria-pressed={tab === 'queue'} className={`btn !py-1.5 ${tab === 'queue' ? 'bg-mist text-ink' : 'text-dim hover:text-mist'}`}><ListMusic size={16} />Queue</button>
                <button onClick={() => setTab('eq')} aria-pressed={tab === 'eq'} className={`btn !py-1.5 ${tab === 'eq' ? 'bg-mist text-ink' : 'text-dim hover:text-mist'}`}><SlidersHorizontal size={16} />Sound</button>
              </div>
            </div>
            <div className="mt-7 grid place-items-center"><Cover id={t.id} has={!!t.cover_path} size={Math.min(320, typeof window !== 'undefined' ? window.innerWidth - 64 : 280)} className="shadow-[0_40px_80px_-20px_rgba(0,0,0,.85)] !rounded-[20px]" /></div>
            <h2 className="font-display mt-8 text-4xl leading-[1.05] truncate" style={{ fontWeight: 400 }}>{t.title}</h2>
            <p className="text-dim truncate mt-1.5 text-[15px]">{t.artist}</p>
            {p.previewOnly && <p className="mt-2 text-xs text-warn">Guest preview: the first {Math.round(p.duration) || 40} seconds only.</p>}
            {p.limitMsg && <p className="mt-2 text-sm text-warn">{p.limitMsg}</p>}
            <input type="range" min={0} max={p.duration || 1} step={0.5} value={Math.min(p.position, p.duration || 1)} style={fill(Math.min(p.position, p.duration || 1), 0, p.duration || 1)} onChange={(e) => p.seek(Number(e.target.value))} aria-label="Seek" className="w-full mt-6" />
            <div className="flex justify-between text-xs text-dim tabular-nums -mt-0.5"><span>{fmtTime(p.position)}</span><span>{fmtTime(p.duration)}</span></div>
            <div className="mt-4 grid place-items-center"><Controls big /></div>

            <div className="mt-6 flex-1">
              {tab === 'queue' ? (
                <ol className="space-y-1">
                  {p.queue.map((q, i) => (
                    <li key={q.id + i} className={`flex items-center gap-2 rounded-xl px-3 py-2 ${i === p.index ? 'bg-white/[.08]' : ''}`}>
                      <button className="flex-1 min-w-0 text-left" onClick={() => p.jumpTo(i)}><span className={`block truncate text-sm ${i === p.index ? 'text-gold2 font-semibold' : 'font-medium'}`}>{q.title}</span><span className="block truncate text-xs text-dim">{q.artist}</span></button>
                      {i !== p.index && <button className="p-1.5 text-dim" aria-label={`Remove ${q.title} from queue`} onClick={() => p.removeFromQueue(i)}><X size={16} /></button>}
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="space-y-4">
                  <label className="block text-sm"><span className="flex items-center justify-between text-dim"><span className="flex items-center gap-2"><Volume2 size={16} />Volume</span><span>{Math.round(p.volume * 100)}%</span></span>
                    <input type="range" min={0} max={1} step={0.01} value={p.volume} style={fill(p.volume, 0, 1)} onChange={(e) => p.setVolume(Number(e.target.value))} aria-label="Volume" className="w-full" /></label>
                  {!p.eqAvailable && <p className="text-sm text-warn">The equalizer isn’t available for this audio source on your browser.</p>}
                  <div className="flex flex-wrap gap-2">{Object.keys(EQ_PRESETS).map((n) => <button key={n} onClick={() => p.setEq({ preset: n })} aria-pressed={p.eq.preset === n} className={`btn ${p.eq.preset === n ? 'btn-primary' : 'btn-ghost'}`}>{n}</button>)}</div>
                  {([['low', 'Bass'], ['mid', 'Voice'], ['high', 'Treble']] as const).map(([k, label]) => (
                    <label key={k} className="block text-sm"><span className="flex justify-between text-dim"><span>{label}</span><span>{p.eq[k] > 0 ? '+' : ''}{p.eq[k]} dB</span></span>
                      <input type="range" min={-12} max={12} step={1} value={p.eq[k]} style={fill(p.eq[k], -12, 12)} disabled={!p.eqAvailable} onChange={(e) => p.setEq({ [k]: Number(e.target.value) })} className="w-full" /></label>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
