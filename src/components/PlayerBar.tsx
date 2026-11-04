'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Play, Pause, SkipBack, SkipForward, ChevronDown, X, MonitorSmartphone, Moon, EyeOff,
} from 'lucide-react';
import { usePlayer } from '@/lib/player';
import { fmtTime } from '@/lib/format';
import { Cover, coverHue } from './ui';
import { useRemote } from './Remote';
import FavButton from './FavButton';
import TrackMenu from './TrackMenu';
import { FullLyrics, LyricsPreview } from './Lyrics';
import { Controls, MiniSeek, SeekBar, VolumeControl } from './PlayerControls';
import { Queue } from './PlayerQueue';
import { SleepTimer } from './SleepTimer';

/* ---------- Main ---------- */
export default function PlayerBar({ miniHidden = false, onHide }: { miniHidden?: boolean; onHide?: () => void }) {
  const p = usePlayer();
  const remote = useRemote();
  const open = p.fullOpen;
  const [sleepOpen, setSleepOpen] = useState(false);
  const [lyricsOpen, setLyricsOpen] = useState(false);
  const [pullOffset, setPullOffset] = useState(0);
  const [pulling, setPulling] = useState(false);
  const touchY = useRef<number | null>(null);
  const pullDistance = useRef(0);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const t = p.current;

  // (Lock-screen / headset controls are registered once, in PlayerProvider.)

  useEffect(() => {
    if (!open) return;
    setPullOffset(0);
    setPulling(false);
    if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null; }
  }, [open]);

  // Full-player: scroll lock, focus, keyboard shortcuts
  useEffect(() => {
    if (!open) { setLyricsOpen(false); return; }
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtn.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (lyricsOpen || sleepOpen) return;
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
  }, [open, p, lyricsOpen, sleepOpen]);

  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);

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
      {!miniHidden && <div className="fixed inset-x-0 bottom-[calc(64px+var(--safe-b))] md:bottom-0 md:left-64 z-40 px-2 md:px-0">
        {remote.controller && (
          <div className="mx-auto max-w-3xl mb-1 rounded-lg bg-plum2 px-3.5 py-1 text-sm flex items-center gap-2 shadow-lift">
            <MonitorSmartphone size={16} className="text-mint shrink-0" />
            <span className="truncate flex-1">Controlling {remote.controller.deviceName}{remote.status ? ` · ${remote.status.title}` : ''}</span>
            <button className="p-3" aria-label="Previous on remote" onClick={() => remote.controller!.send({ action: 'prev' })}><SkipBack size={16} /></button>
            <button className="p-3" aria-label={remote.status?.playing ? 'Pause remote' : 'Resume remote'} onClick={() => remote.controller!.send({ action: remote.status?.playing ? 'pause' : 'resume' })}>{remote.status?.playing ? <Pause size={16} /> : <Play size={16} />}</button>
            <button className="p-3" aria-label="Next on remote" onClick={() => remote.controller!.send({ action: 'next' })}><SkipForward size={16} /></button>
            <button className="p-3 text-dim" aria-label="Disconnect" onClick={remote.disconnect}><X size={16} /></button>
          </div>
        )}
        {t && (
          <div onTouchStart={(e) => { miniY.current = e.touches[0].clientY; }} onTouchEnd={(e) => { if (miniY.current !== null && miniY.current - e.changedTouches[0].clientY > 40) p.openPlayer(); miniY.current = null; }} className="mx-auto max-w-3xl md:max-w-none md:mx-0 rounded-lg md:rounded-none bg-plum2 md:bg-[#000] md:border-t border-white/10 shadow-[0_8px_24px_-8px_rgba(0,0,0,.8)] md:shadow-none overflow-hidden">
            <MiniSeek p={p} />
            <div className="flex items-center gap-3 p-2.5 pt-0 md:px-6">
              <button className="flex items-center gap-3 min-w-0 flex-1 text-left" onClick={p.openPlayer} aria-haspopup="dialog">
                <span className="sr-only">Open player: </span>
                <Cover id={t.id} has={!!t.cover_path} size={44} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{t.title}</span>
                  <span className="block truncate text-xs text-dim">{p.previewOnly ? 'Preview · sign in for the full song' : t.artist}</span>
                </span>
              </button>
              <FavButton trackId={t.id} size={18} className="hidden sm:grid" />
              <Controls p={p} />
              <button onClick={() => setSleepOpen(true)} aria-label="Sleep timer" aria-haspopup="dialog" className="grid place-items-center size-12 rounded-full text-dim hover:text-mist transition shrink-0"><Moon size={19} /></button>
              {onHide && <button onClick={onHide} aria-label="Hide player bar" title="Hide player bar" className="grid place-items-center size-12 rounded-full text-dim hover:text-mist transition shrink-0"><EyeOff size={19} /></button>}
              <span className="hidden md:block text-xs tabular-nums text-dim w-24 text-right">{fmtTime(p.position)} / {fmtTime(p.duration)}</span>
              <VolumeControl p={p} className="hidden md:flex w-44" />
            </div>
          </div>
        )}
      </div>}

      {/* Full player ("song window"): banner, playback controls, lyrics preview, queue and sound */}
      {open && t && (
        <div
          className={`fixed inset-0 z-50 bg-ink overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y pb-[var(--safe-b)] animate-sheet ${pulling ? '' : 'transition-transform duration-300 ease-out motion-reduce:transition-none'}`}
          style={{ transform: pullOffset ? `translateY(${pullOffset}px)` : undefined }}
          role="dialog" aria-modal="true" aria-label="Music player"
          onTouchStart={(e) => {
            touchY.current = e.currentTarget.scrollTop === 0 ? e.touches[0].clientY : null;
            pullDistance.current = 0;
          }}
          onTouchMove={(e) => {
            if (touchY.current === null || e.currentTarget.scrollTop > 0) return;
            const distance = Math.max(0, e.touches[0].clientY - touchY.current);
            pullDistance.current = distance;
            if (distance > 0) {
              setPulling(true);
              setPullOffset(Math.min(distance * 0.6, window.innerHeight));
            }
          }}
          onTouchEnd={(e) => {
            if (touchY.current !== null && pullDistance.current > 110) {
              setPulling(false);
              setPullOffset(window.innerHeight);
              const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300;
              closeTimer.current = setTimeout(() => { p.closePlayer(); closeTimer.current = null; }, delay);
            } else {
              setPulling(false);
              setPullOffset(0);
            }
            touchY.current = null;
            pullDistance.current = 0;
          }}
          onTouchCancel={() => { touchY.current = null; pullDistance.current = 0; setPulling(false); setPullOffset(0); }}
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
            <div className="mx-auto h-1 w-10 rounded-full bg-white/20 mb-2 md:hidden" aria-hidden />
            <div className="flex items-center gap-2">
              <div className="flex items-center shrink-0">
                <button ref={closeBtn} onClick={p.closePlayer} aria-label="Close player" className="group grid place-items-center size-12 -ml-2 rounded-full hover:bg-white/10 transition shrink-0"><ChevronDown className="transition-transform duration-200 group-hover:translate-y-1 group-active:translate-y-1 motion-reduce:transition-none" size={26} /></button>
                <button onClick={() => setSleepOpen(true)} aria-label="Sleep timer" aria-haspopup="dialog" className="grid place-items-center size-12 rounded-full text-dim hover:text-mist transition"><Moon size={19} /></button>
              </div>
            </div>

            {/* Cover scales down when paused, up when playing */}
            <div className="mt-6 grid place-items-center">
              <div className={`transition-transform duration-500 ease-out motion-reduce:transition-none ${p.playing ? 'scale-100' : 'scale-[.88]'}`}
                style={{ width: 'min(320px, calc(100vw - 56px))', aspectRatio: '1' }}>
                <Cover id={t.id} has={!!t.cover_path} size={320} className="!w-full !h-full shadow-[0_40px_80px_-20px_rgba(0,0,0,.85)] !rounded-lg" />
              </div>
            </div>

            <div className="mt-7 flex items-end justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-2xl sm:text-3xl leading-tight truncate" style={{ fontWeight: 700 }}>{t.title}</h2>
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

            <div className="mt-6 flex-1 min-w-0">
              <Queue p={p} />
            </div>

            <p className="hidden md:block mt-4 text-center text-[11px] text-dim/70">
              Space play/pause · ← → seek · Shift+← → track · ↑ ↓ volume · M mute · L lyrics · Esc close
            </p>
          </div>
        </div>
      )}
      {open && t && lyricsOpen && <FullLyrics track={t} onClose={() => setLyricsOpen(false)} />}
      <SleepTimer p={p} open={sleepOpen} onClose={() => setSleepOpen(false)} />
    </>
  );
}
