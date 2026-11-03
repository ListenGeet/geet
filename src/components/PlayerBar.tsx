'use client';
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import Link from 'next/link';
import {
  Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Repeat1, ChevronDown, ListMusic, Mic2,
  SlidersHorizontal, X, Loader2, MonitorSmartphone, Volume2, Volume1, VolumeX, RotateCcw, RotateCw, Sparkles,
} from 'lucide-react';
import { usePlayer, EQ_PRESETS } from '@/lib/player';
import { fmtTime } from '@/lib/format';
import { useApp } from '@/lib/app';
import { useLoad } from '@/lib/hooks';
import { similarTo } from '@/lib/recs';
import { Cover, coverHue } from './ui';
import { useRemote } from './Remote';
import FavButton from './FavButton';
import TrackMenu from './TrackMenu';
import { FullLyrics, LyricsPreview } from './Lyrics';
import { TrackRow } from './TrackList';

type P = ReturnType<typeof usePlayer>;

const fill = (v: number, min: number, max: number) =>
  ({ '--p': `${((v - min) / (max - min || 1)) * 100}%` }) as CSSProperties;

const buzz = (ms = 8) => { try { navigator.vibrate?.(ms); } catch {} };

/* ---------- Transport controls (hoisted so buttons never remount) ---------- */
function Controls({ p, big = false }: { p: P; big?: boolean }) {
  const side = big ? 'p-2 sm:p-3' : 'p-2';
  const skipBy = (d: number) => { buzz(); p.seek(Math.max(0, Math.min(p.duration || 0, p.position + d))); };
  return (
    <div className={`flex items-center ${big ? 'w-full max-w-sm justify-between sm:gap-2' : 'gap-1 sm:gap-3'}`}>
      <button onClick={p.toggleShuffle} aria-pressed={p.shuffle} aria-label={`Shuffle ${p.shuffle ? 'on' : 'off'}`}
        className={`${side} rounded-full transition-colors hover:text-mist ${p.shuffle ? 'text-gold' : 'text-dim'} ${big ? '' : 'hidden sm:block'}`}>
        <Shuffle size={big ? 20 : 18} />
      </button>

      {big && (
        <button onClick={() => skipBy(-10)} aria-label="Back 10 seconds" className={`${side} rounded-full text-dim hover:text-mist transition-colors relative`}>
          <RotateCcw size={24} /><span className="absolute inset-0 grid place-items-center text-[8px] font-bold pt-0.5">10</span>
        </button>
      )}

      <button onClick={p.prev} aria-label="Previous" className={`${side} rounded-full text-mist/90 hover:text-white active:scale-90 transition`}>
        <SkipBack size={big ? 26 : 20} fill="currentColor" />
      </button>

      <button
        onClick={() => { buzz(12); p.toggle(); }}
        aria-label={p.playing ? 'Pause' : 'Play'}
        className={`grid place-items-center rounded-full bg-mist text-ink transition active:scale-95 hover:bg-white shrink-0
          ${big ? 'size-16 sm:size-[72px] shadow-[0_14px_36px_-10px_rgba(255,255,255,.35)]' : 'size-10'}`}
      >
        {p.loading ? <Loader2 className="animate-spin motion-reduce:animate-none" size={big ? 28 : 18} />
          : p.playing ? <Pause size={big ? 30 : 20} fill="currentColor" />
          : <Play size={big ? 30 : 20} fill="currentColor" className="ml-0.5" />}
      </button>

      <button onClick={p.next} aria-label="Next" className={`${side} rounded-full text-mist/90 hover:text-white active:scale-90 transition`}>
        <SkipForward size={big ? 26 : 20} fill="currentColor" />
      </button>

      {big && (
        <button onClick={() => skipBy(10)} aria-label="Forward 10 seconds" className={`${side} rounded-full text-dim hover:text-mist transition-colors relative`}>
          <RotateCw size={24} /><span className="absolute inset-0 grid place-items-center text-[8px] font-bold pt-0.5">10</span>
        </button>
      )}

      <button onClick={p.cycleRepeat} aria-label={`Repeat ${p.repeat}`}
        className={`${side} rounded-full transition-colors hover:text-mist ${p.repeat !== 'off' ? 'text-gold' : 'text-dim'} ${big ? '' : 'hidden sm:block'}`}>
        {p.repeat === 'one' ? <Repeat1 size={big ? 20 : 18} /> : <Repeat size={big ? 20 : 18} />}
      </button>
    </div>
  );
}

/* ---------- Volume: mute button + slider, reused in the mini bar and full player ---------- */
function VolumeControl({ p, className = '' }: { p: P; className?: string }) {
  const lastVol = useRef(0.8);
  const muted = p.volume === 0;
  const Icon = muted ? VolumeX : p.volume < 0.5 ? Volume1 : Volume2;
  const toggleMute = () => {
    if (muted) p.setVolume(lastVol.current || 0.8);
    else { lastVol.current = p.volume; p.setVolume(0); }
  };
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button onClick={toggleMute} aria-label={muted ? 'Unmute' : 'Mute'} aria-pressed={muted}
        className="p-2 rounded-full text-dim hover:text-mist transition-colors shrink-0">
        <Icon size={20} />
      </button>
      <input type="range" min={0} max={1} step={0.01} value={p.volume} style={fill(p.volume, 0, 1)}
        onChange={(e) => p.setVolume(Number(e.target.value))}
        aria-label="Volume" aria-valuetext={`${Math.round(p.volume * 100)}%`} className="flex-1 min-w-0" />
      <span className="w-9 text-right text-xs tabular-nums text-dim shrink-0">{Math.round(p.volume * 100)}%</span>
    </div>
  );
}

/* ---------- Mini-bar progress line: click or drag to seek ---------- */
function MiniSeek({ p }: { p: P }) {
  const [scrub, setScrub] = useState<number | null>(null);
  const max = p.duration || 1;
  const value = Math.min(scrub ?? p.position, max);
  const pct = (value / max) * 100;
  const commit = () => { if (scrub !== null) { p.seek(scrub); setScrub(null); } };

  return (
    <div className="group relative h-3 cursor-pointer touch-none">
      {/* visible line grows on hover/drag */}
      <div className={`absolute inset-x-0 top-0 bg-white/10 transition-[height] ${scrub !== null ? 'h-1.5' : 'h-[3px] group-hover:h-1.5'}`}>
        <div className={`h-full bg-gold shadow-[0_0_10px_rgba(232,176,74,.7)] rounded-r-full ${scrub !== null ? '' : 'transition-[width] duration-300 ease-linear'}`}
          style={{ width: `${pct}%` }} />
      </div>
      {/* invisible slider on top handles all input (mouse, touch, keyboard) */}
      <input type="range" min={0} max={max} step={0.5} value={value}
        onChange={(e) => setScrub(Number(e.target.value))}
        onPointerUp={commit} onTouchEnd={commit} onKeyUp={commit} onBlur={commit}
        aria-label="Seek" aria-valuetext={`${fmtTime(value)} of ${fmtTime(max)}`}
        className="absolute inset-0 w-full h-full m-0 opacity-0 cursor-pointer" />
    </div>
  );
}

/* ---------- Seek bar with local scrubbing + time bubble ---------- */
function SeekBar({ p }: { p: P }) {
  const [scrub, setScrub] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(false);
  const max = p.duration || 1;
  const value = Math.min(scrub ?? p.position, max);
  const commit = () => { if (scrub !== null) { p.seek(scrub); setScrub(null); } };

  return (
    <div className="mt-6">
      <div className="relative">
        {scrub !== null && (
          <div className="absolute -top-9 -translate-x-1/2 rounded-lg bg-mist text-ink text-xs font-semibold tabular-nums px-2 py-1 shadow-lift pointer-events-none"
            style={{ left: `clamp(24px, ${(value / max) * 100}%, calc(100% - 24px))` }}>
            {fmtTime(value)}
          </div>
        )}
        <input type="range" min={0} max={max} step={0.5} value={value} style={fill(value, 0, max)}
          onChange={(e) => setScrub(Number(e.target.value))}
          onPointerUp={commit} onKeyUp={commit} onBlur={commit} onTouchEnd={commit}
          aria-label="Seek" aria-valuetext={`${fmtTime(value)} of ${fmtTime(max)}`} className="w-full" />
      </div>
      <div className="flex justify-between text-xs text-dim tabular-nums -mt-0.5">
        <span>{fmtTime(value)}</span>
        <button onClick={() => setRemaining((r) => !r)} aria-label="Toggle remaining time" className="hover:text-mist transition-colors">
          {remaining ? `-${fmtTime(Math.max(0, max - value))}` : fmtTime(p.duration)}
        </button>
      </div>
    </div>
  );
}

/* ---------- Queue ---------- */
function Queue({ p }: { p: P }) {
  const cur = useRef<HTMLLIElement>(null);
  useEffect(() => { cur.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [p.index]);

  const row = (q: P['queue'][number], i: number) => {
    const active = i === p.index;
    return (
      <li key={q.id + i} ref={active ? cur : undefined}
        className={`group flex items-center gap-2 rounded-xl px-2 py-1.5 transition-colors ${active ? 'bg-white/[.08]' : 'hover:bg-white/[.04]'}`}>
        <button className="flex items-center gap-3 flex-1 min-w-0 text-left" onClick={() => p.jumpTo(i)} aria-current={active ? 'true' : undefined}>
          <Cover id={q.id} has={!!q.cover_path} size={40} />
          <span className="min-w-0">
            <span className={`block truncate text-sm ${active ? 'text-gold2 font-semibold' : 'font-medium'}`}>{q.title}</span>
            <span className="block truncate text-xs text-dim">{q.artist}</span>
          </span>
        </button>
        {active ? (
          <span aria-hidden className="flex items-end gap-[2px] h-3.5 mr-2">
            {[0, 1, 2].map((b) => (
              <i key={b} className={`w-[3px] rounded-full bg-gold ${p.playing ? 'animate-pulse motion-reduce:animate-none' : ''}`}
                style={{ height: p.playing ? `${60 + ((b * 37) % 40)}%` : '40%', animationDelay: `${b * 150}ms` }} />
            ))}
          </span>
        ) : (
          <button className="p-2 text-dim hover:text-mist md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition"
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
            className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${p.autoplay ? 'bg-gold' : 'bg-white/15'}`}>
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

/* ---------- Similar songs ---------- */
function Similar({ p }: { p: P }) {
  const t = p.current;
  const res = useLoad(() => (t ? similarTo(t.id, [], 15) : Promise.resolve([])), [t?.id], !!t);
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

/* ---------- Sound / EQ (volume lives under the transport controls) ---------- */
function Sound({ p }: { p: P }) {
  const dirty = p.eq.low !== 0 || p.eq.mid !== 0 || p.eq.high !== 0;

  return (
    <div className="space-y-5">
      {!p.eqAvailable && <p className="text-sm text-warn">The equalizer isn’t available for this audio source on your browser.</p>}

      <div className={p.eqAvailable ? '' : 'opacity-50 pointer-events-none'}>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-[11px] uppercase tracking-widest text-dim">Equalizer</h3>
          {dirty && <button onClick={() => p.setEq({ low: 0, mid: 0, high: 0 })} className="text-xs text-dim hover:text-mist transition-colors">Reset</button>}
        </div>
        <div className="flex gap-2 overflow-x-auto max-w-full pb-2 snap-x [scrollbar-width:none] overscroll-x-contain">
          {Object.keys(EQ_PRESETS).map((n) => (
            <button key={n} onClick={() => { buzz(); p.setEq({ preset: n }); }} aria-pressed={p.eq.preset === n}
              className={`btn shrink-0 snap-start ${p.eq.preset === n ? 'btn-primary' : 'btn-ghost'}`}>{n}</button>
          ))}
        </div>
        <div className="mt-3 space-y-4">
          {([['low', 'Bass'], ['mid', 'Voice'], ['high', 'Treble']] as const).map(([k, label]) => (
            <label key={k} className="block text-sm">
              <span className="flex justify-between text-dim"><span>{label}</span><span className="tabular-nums">{p.eq[k] > 0 ? '+' : ''}{p.eq[k]} dB</span></span>
              <input type="range" min={-12} max={12} step={1} value={p.eq[k]} style={fill(p.eq[k], -12, 12)}
                disabled={!p.eqAvailable} onChange={(e) => p.setEq({ [k]: Number(e.target.value) })} className="w-full" />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- Main ---------- */
export default function PlayerBar() {
  const p = usePlayer();
  const remote = useRemote();
  const open = p.fullOpen;
  const [tab, setTab] = useState<'queue' | 'similar' | 'eq'>('queue');
  const [lyricsOpen, setLyricsOpen] = useState(false);
  const touchY = useRef<number | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const t = p.current;

  // (Lock-screen / headset controls are registered once, in PlayerProvider.)

  // Full-player: scroll lock, focus, keyboard shortcuts
  useEffect(() => {
    if (!open) { setLyricsOpen(false); return; }
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtn.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (lyricsOpen) return;
      const el = e.target as HTMLElement;
      if (e.key === 'Escape') return p.closePlayer();
      if (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && (el as HTMLInputElement).type !== 'range')) return;
      if (e.key === ' ' && el.tagName !== 'BUTTON') { e.preventDefault(); p.toggle(); }
      else if (e.key === 'ArrowRight' && e.shiftKey) p.next();
      else if (e.key === 'ArrowLeft' && e.shiftKey) p.prev();
      else if (el.tagName !== 'INPUT' && e.key === 'ArrowRight') p.seek(Math.min(p.duration, p.position + 5));
      else if (el.tagName !== 'INPUT' && e.key === 'ArrowLeft') p.seek(Math.max(0, p.position - 5));
      else if (el.tagName !== 'INPUT' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        p.setVolume(Math.max(0, Math.min(1, p.volume + (e.key === 'ArrowUp' ? 0.05 : -0.05))));
      }
      else if (e.key.toLowerCase() === 'm') p.setVolume(p.volume === 0 ? 0.8 : 0);
      else if (e.key.toLowerCase() === 'l') setLyricsOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, p, lyricsOpen]);

  // Keyboard shortcuts while the full player is closed: Space play/pause, Shift+arrows change track.
  useEffect(() => {
    if (open || !t) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(el.tagName) || el.isContentEditable || el.closest('[role="dialog"]')) return;
      if (e.key === ' ') { e.preventDefault(); p.toggle(); }
      else if (e.key === 'ArrowRight' && e.shiftKey) p.next();
      else if (e.key === 'ArrowLeft' && e.shiftKey) p.prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, t, p]);

  const miniY = useRef<number | null>(null);

  if (!t && !remote.controller) return null;

  return (
    <>
      {/* Mini bar */}
      <div className="fixed inset-x-0 bottom-[calc(58px+var(--safe-b))] md:bottom-0 md:left-64 z-40 px-2 md:px-0">
        {remote.controller && (
          <div className="mx-auto max-w-3xl mb-1 rounded-2xl bg-plum2/90 backdrop-blur-xl border border-white/10 px-3.5 py-2.5 text-sm flex items-center gap-2 shadow-lift">
            <MonitorSmartphone size={16} className="text-mint shrink-0" />
            <span className="truncate flex-1">Controlling {remote.controller.deviceName}{remote.status ? ` · ${remote.status.title}` : ''}</span>
            <button className="p-1.5" aria-label="Previous on remote" onClick={() => remote.controller!.send({ action: 'prev' })}><SkipBack size={16} /></button>
            <button className="p-1.5" aria-label={remote.status?.playing ? 'Pause remote' : 'Resume remote'} onClick={() => remote.controller!.send({ action: remote.status?.playing ? 'pause' : 'resume' })}>{remote.status?.playing ? <Pause size={16} /> : <Play size={16} />}</button>
            <button className="p-1.5" aria-label="Next on remote" onClick={() => remote.controller!.send({ action: 'next' })}><SkipForward size={16} /></button>
            <button className="p-1.5 text-dim" aria-label="Disconnect" onClick={remote.disconnect}><X size={16} /></button>
          </div>
        )}
        {t && (
          <div onTouchStart={(e) => { miniY.current = e.touches[0].clientY; }} onTouchEnd={(e) => { if (miniY.current !== null && miniY.current - e.changedTouches[0].clientY > 40) p.openPlayer(); miniY.current = null; }} className="mx-auto max-w-3xl md:max-w-none md:mx-0 rounded-2xl md:rounded-none bg-plum/85 backdrop-blur-2xl border md:border-0 md:border-t border-white/10 shadow-[0_20px_50px_-12px_rgba(0,0,0,.8)] md:shadow-none overflow-hidden">
            <MiniSeek p={p} />
            <div className="flex items-center gap-3 p-2.5 pt-0 md:px-6">
              <button className="flex items-center gap-3 min-w-0 flex-1 text-left" onClick={p.openPlayer} aria-label="Open player" aria-haspopup="dialog">
                <Cover id={t.id} has={!!t.cover_path} size={44} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{t.title}</span>
                  <span className="block truncate text-xs text-dim">{p.previewOnly ? 'Preview · sign in for the full song' : t.artist}</span>
                </span>
              </button>
              <FavButton trackId={t.id} size={18} className="hidden sm:grid" />
              <Controls p={p} />
              <span className="hidden md:block text-xs tabular-nums text-dim w-24 text-right">{fmtTime(p.position)} / {fmtTime(p.duration)}</span>
              <VolumeControl p={p} className="hidden md:flex w-44" />
            </div>
          </div>
        )}
      </div>

      {/* Full player ("song window"): banner, playback controls, lyrics preview, queue and sound */}
      {open && t && (
        <div
          className="fixed inset-0 z-50 bg-ink overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y pb-[var(--safe-b)] animate-sheet"
          role="dialog" aria-modal="true" aria-label="Now playing"
          onTouchStart={(e) => { touchY.current = e.currentTarget.scrollTop === 0 ? e.touches[0].clientY : null; }}
          onTouchEnd={(e) => {
            if (touchY.current !== null && e.changedTouches[0].clientY - touchY.current > 110) p.closePlayer();
            touchY.current = null;
          }}
        >
          {/* Banner: the cover, blurred, fading into the page; falls back to a glow in the cover's hue */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[72vh] overflow-hidden transition-opacity duration-700" style={{ opacity: p.playing ? 1 : 0.6 }}>
            {t.cover_path && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/cover/${t.id}`} alt="" className="absolute inset-0 h-full w-full object-cover scale-125 blur-3xl opacity-50" />
            )}
            <div className="absolute inset-0" style={{ background: `radial-gradient(70% 60% at 50% 0%, hsl(${coverHue(t.id)} 60% 42% / .45), transparent 70%)` }} />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-ink/50 to-ink" />
          </div>

          <div className="relative mx-auto w-full max-w-md px-5 sm:px-6 pt-2 pb-5 min-h-dvh flex flex-col">
            <div className="mx-auto h-1 w-10 rounded-full bg-white/20 mb-2" aria-hidden />
            <div className="flex justify-between items-center gap-2">
              <button ref={closeBtn} onClick={p.closePlayer} aria-label="Close player" className="grid place-items-center size-10 -ml-2 rounded-full hover:bg-white/10 transition shrink-0"><ChevronDown size={26} /></button>
              <div role="tablist" className="flex gap-1 rounded-full bg-black/30 p-1 ring-1 ring-white/10 backdrop-blur min-w-0">
                {([['queue', 'Queue', ListMusic], ['similar', 'Similar', Sparkles], ['eq', 'Sound', SlidersHorizontal]] as const).map(([id, label, Icon]) => (
                  <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} aria-label={label} className={`btn !py-1.5 !px-3 ${tab === id ? 'bg-mist text-ink' : 'text-dim hover:text-mist'}`}>
                    <Icon size={16} /><span className={tab === id ? '' : 'hidden sm:inline'}>{label}</span>
                  </button>
                ))}
                <button onClick={() => setLyricsOpen(true)} className="btn !py-1.5 !px-3 text-dim hover:text-mist" aria-label="Open lyrics"><Mic2 size={16} /><span className="hidden sm:inline">Lyrics</span></button>
              </div>
            </div>

            {/* Cover scales down when paused, up when playing */}
            <div className="mt-6 grid place-items-center">
              <div className={`transition-transform duration-500 ease-out motion-reduce:transition-none ${p.playing ? 'scale-100' : 'scale-[.88]'}`}
                style={{ width: 'min(320px, calc(100vw - 56px))', aspectRatio: '1' }}>
                <Cover id={t.id} has={!!t.cover_path} size={320} className="!w-full !h-full shadow-[0_40px_80px_-20px_rgba(0,0,0,.85)] !rounded-[20px]" />
              </div>
            </div>

            <div className="mt-7 flex items-end justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-3xl sm:text-4xl leading-[1.05] truncate" style={{ fontWeight: 400 }}>{t.title}</h2>
                {t.artist && t.artist.toLowerCase() !== 'unknown artist'
                  ? <Link href={`/artist/${encodeURIComponent(t.artist)}`} onClick={p.closePlayer} className="block text-dim truncate mt-1.5 text-[15px] hover:text-mist hover:underline underline-offset-4">{t.artist}</Link>
                  : <p className="text-dim truncate mt-1.5 text-[15px]">{t.artist}</p>}
              </div>
              <div className="flex items-center shrink-0 -mr-2">
                <FavButton trackId={t.id} size={22} />
                <TrackMenu track={t} />
              </div>
            </div>
            <span aria-live="polite" className="text-xs text-dim h-4 mt-1">{p.loading ? 'Buffering…' : ''}</span>

            {p.previewOnly && <p className="mt-1 text-xs text-warn">Guest preview: the first {Math.round(p.duration) || 40} seconds only.</p>}
            {p.limitMsg && <p className="mt-2 text-sm text-warn">{p.limitMsg}</p>}

            <SeekBar p={p} />
            <div className="mt-3 grid place-items-center"><Controls p={p} big /></div>
            <VolumeControl p={p} className="mt-3" />

            <LyricsPreview track={t} position={p.position} onOpen={() => setLyricsOpen(true)} />

            <div className="mt-6 flex-1 min-w-0" role="tabpanel">
              {tab === 'queue' ? <Queue p={p} /> : tab === 'similar' ? <Similar p={p} /> : <Sound p={p} />}
            </div>

            <p className="hidden md:block mt-4 text-center text-[11px] text-dim/70">
              Space play/pause · ← → seek · Shift+← → track · ↑ ↓ volume · M mute · L lyrics · Esc close
            </p>
          </div>
        </div>
      )}
      {open && t && lyricsOpen && <FullLyrics track={t} onClose={() => setLyricsOpen(false)} />}
    </>
  );
}
