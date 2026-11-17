'use client';
import { useEffect, useRef, useState, type RefObject, type TouchEvent } from 'react';
import Link from 'next/link';
import { ChevronDown, MicVocal, Moon } from 'lucide-react';
import { usePlayer } from '@/lib/player';
import { Cover, coverHue } from './ui';
import { useRemote } from './Remote';
import FavButton from './FavButton';
import TrackMenu from './TrackMenu';
import { FullLyrics, LyricsPreview } from './Lyrics';
import { Controls, SeekBar, VolumeControl } from './PlayerControls';
import { Queue } from './PlayerQueue';
import { SleepTimer } from './SleepTimer';
import type { PlayerState } from './player-types';
import MiniPlayer from './MiniPlayer';

const ICON_BTN =
  'grid place-items-center size-11 rounded-full text-dim hover:text-mist hover:bg-white/10 active:scale-95 transition shrink-0';

/* ---------- Hooks ---------- */

/** Full player open: scroll lock, focus the close button, keyboard shortcuts. */
function useFullPlayerKeys(
  open: boolean,
  p: PlayerState,
  lyricsOpen: boolean,
  sleepOpen: boolean,
  closeBtn: RefObject<HTMLButtonElement | null>,
  openLyrics: () => void,
) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtn.current?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (lyricsOpen || sleepOpen) return;
      const el = e.target as HTMLElement;
      if (e.key === 'Escape') return p.closePlayer();
      const typing =
        el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && (el as HTMLInputElement).type !== 'range');
      if (typing) return;
      const onInput = el.tagName === 'INPUT';

      if (e.key === ' ' && el.tagName !== 'BUTTON') {
        e.preventDefault();
        p.toggle();
      } else if (e.key === 'ArrowRight' && e.shiftKey) p.next();
      else if (e.key === 'ArrowLeft' && e.shiftKey) p.prev();
      else if (!onInput && e.key === 'ArrowRight') p.seek(Math.min(p.duration, p.position + 5));
      else if (!onInput && e.key === 'ArrowLeft') p.seek(Math.max(0, p.position - 5));
      else if (!onInput && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        const delta = e.key === 'ArrowUp' ? 0.05 : -0.05;
        p.setVolume(Math.max(0, Math.min(1, p.volume + delta)));
      } else if (e.key.toLowerCase() === 'm') p.setVolume(p.volume === 0 ? 0.8 : 0);
      else if (e.key.toLowerCase() === 'l') openLyrics();
    };

    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, p, lyricsOpen, sleepOpen, closeBtn, openLyrics]);
}

/** Full player closed: Space play/pause, Shift+arrows change track. */
function useMiniKeys(active: boolean, p: PlayerState) {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(el.tagName) ||
        el.isContentEditable ||
        el.closest('[role="dialog"]')
      )
        return;
      if (e.key === ' ') {
        e.preventDefault();
        p.toggle();
      } else if (e.key === 'ArrowRight' && e.shiftKey) p.next();
      else if (e.key === 'ArrowLeft' && e.shiftKey) p.prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, p]);
}

/** Drag-down-to-dismiss for the full player sheet. */
function usePullToClose(open: boolean, onClose: () => void) {
  const [offset, setOffset] = useState(0);
  const [pulling, setPulling] = useState(false);
  const startY = useRef<number | null>(null);
  const distance = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };
  const reset = () => {
    startY.current = null;
    distance.current = 0;
    setPulling(false);
    setOffset(0);
  };

  useEffect(() => {
    if (!open) return;
    setOffset(0);
    setPulling(false);
    clearTimer();
  }, [open]);

  useEffect(() => clearTimer, []);

  const handlers = {
    onTouchStart: (e: TouchEvent<HTMLDivElement>) => {
      startY.current = e.currentTarget.scrollTop === 0 ? e.touches[0].clientY : null;
      distance.current = 0;
    },
    onTouchMove: (e: TouchEvent<HTMLDivElement>) => {
      if (startY.current === null || e.currentTarget.scrollTop > 0) return;
      const d = Math.max(0, e.touches[0].clientY - startY.current);
      distance.current = d;
      if (d > 0) {
        setPulling(true);
        setOffset(Math.min(d * 0.6, window.innerHeight));
      }
    },
    onTouchEnd: () => {
      if (startY.current !== null && distance.current > 110) {
        setPulling(false);
        setOffset(window.innerHeight);
        const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300;
        timer.current = setTimeout(() => {
          onClose();
          timer.current = null;
        }, delay);
      } else {
        setPulling(false);
        setOffset(0);
      }
      startY.current = null;
      distance.current = 0;
    },
    onTouchCancel: reset,
  };

  return { offset, pulling, handlers };
}

/* ---------- Main ---------- */
export default function PlayerBar({
  miniHidden = false,
  onHide,
}: {
  miniHidden?: boolean;
  onHide?: () => void;
}) {
  const p = usePlayer();
  const remote = useRemote();
  const open = p.fullOpen;
  const t = p.current;

  const [sleepOpen, setSleepOpen] = useState(false);
  const [lyricsOpen, setLyricsOpen] = useState(false);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const pull = usePullToClose(open, p.closePlayer);

  // (Lock-screen / headset controls are registered once, in PlayerProvider.)

  useEffect(() => {
    if (!open) setLyricsOpen(false);
  }, [open]);

  useFullPlayerKeys(open, p, lyricsOpen, sleepOpen, closeBtn, () => setLyricsOpen(true));
  useMiniKeys(!open && !!t, p);

  if (!t && !remote.controller) return null;

  const hasArtist = !!t?.artist && t.artist.toLowerCase() !== 'unknown artist';

  return (
    <>
      {/* Mini bar */}
      {!miniHidden && (
        <div className="fixed inset-x-0 bottom-[calc(64px+var(--safe-b))] md:bottom-0 md:left-64 z-40 px-2 md:px-0">
          {t && <MiniPlayer p={p} track={t} remote={remote} onHide={onHide} />}
        </div>
      )}

      {/* Full player ("song window") */}
      {open && t && (
        <div
          className={`fixed inset-0 z-50 bg-ink overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y pb-[var(--safe-b)] animate-sheet ${pull.pulling ? '' : 'transition-transform duration-300 ease-out motion-reduce:transition-none'}`}
          style={{ transform: pull.offset ? `translateY(${pull.offset}px)` : undefined }}
          role="dialog"
          aria-modal="true"
          aria-label="Music player"
          {...pull.handlers}
        >
          {/* Ambient banner */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-[72vh] overflow-hidden transition-opacity duration-700"
            style={{ opacity: p.playing ? 1 : 0.6 }}
          >
            {t.cover_path && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/cover/${t.id}`}
                alt=""
                className="absolute inset-0 h-full w-full object-cover scale-125 blur-3xl opacity-50"
              />
            )}
            <div
              className="absolute inset-0"
              style={{
                background: `radial-gradient(70% 60% at 50% 0%, hsl(${coverHue(t.id)} 60% 42% / .45), transparent 70%)`,
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-ink/50 to-ink" />
          </div>

          <div className="relative mx-auto w-full max-w-md md:max-w-5xl px-5 sm:px-6 pt-2 pb-8 min-h-dvh flex flex-col">
            <div className="mx-auto h-1 w-10 rounded-full bg-white/20 mb-2 md:hidden" aria-hidden />

            {/* Header: close · context · sleep timer + menu */}
            <header className="grid grid-cols-[1fr_auto_1fr] items-center">
              <div className="flex">
                <button
                  ref={closeBtn}
                  onClick={p.closePlayer}
                  aria-label="Close player"
                  className="group grid place-items-center size-12 -ml-2 rounded-full hover:bg-white/10 transition"
                >
                  <ChevronDown
                    className="transition-transform duration-200 group-hover:translate-y-1 group-active:translate-y-1 motion-reduce:transition-none"
                    size={26}
                  />
                </button>
              </div>
              <span className="text-[11px] font-semibold uppercase tracking-[.14em] text-dim">
                Now playing
              </span>
              <div className="flex justify-end -mr-2">
                <button
                  onClick={() => setSleepOpen(true)}
                  aria-label="Sleep timer"
                  aria-haspopup="dialog"
                  className={ICON_BTN}
                >
                  <Moon size={19} />
                </button>
                <TrackMenu track={t} />
              </div>
            </header>

            {/* Body: stacked on phones, two columns on desktop */}
            <div className="md:grid md:grid-cols-[minmax(0,420px)_minmax(0,1fr)] md:gap-14 md:items-start md:mt-8 flex-1">
              {/* Cover */}
              <div className="mt-5 md:mt-0 md:sticky md:top-8">
                <div
                  className={`mx-auto aspect-square w-[min(320px,calc(100vw-56px))] md:w-full transition-transform duration-500 ease-out motion-reduce:transition-none ${p.playing ? 'scale-100' : 'scale-[.88]'}`}
                >
                  <Cover
                    id={t.id}
                    has={!!t.cover_path}
                    size={420}
                    className="!w-full !h-full shadow-[0_40px_80px_-20px_rgba(0,0,0,.85)] !rounded-xl"
                  />
                </div>
              </div>

              {/* Info + controls + lists */}
              <div className="min-w-0 flex flex-col">
                <div className="mt-7 md:mt-0 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h2
                      className="font-display text-2xl sm:text-3xl leading-tight truncate"
                      style={{ fontWeight: 700 }}
                    >
                      {t.title}
                    </h2>
                    {hasArtist ? (
                      <Link
                        href={`/artist/${encodeURIComponent(t.artist)}`}
                        onClick={p.closePlayer}
                        className="block text-dim truncate mt-1.5 text-[15px] hover:text-mist hover:underline underline-offset-4"
                      >
                        {t.artist}
                      </Link>
                    ) : (
                      <p className="text-dim truncate mt-1.5 text-[15px]">{t.artist}</p>
                    )}
                  </div>
                  <FavButton trackId={t.id} size={26} />
                </div>

                {/* Status line: reserved height so nothing jumps */}
                <div className="min-h-5 mt-2 text-xs" aria-live="polite">
                  {p.loading ? (
                    <span className="text-dim">Buffering…</span>
                  ) : p.limitMsg ? (
                    <span className="text-warn">{p.limitMsg}</span>
                  ) : p.previewOnly ? (
                    <span className="text-warn">
                      Guest preview: the first {Math.round(p.duration) || 40} seconds only.
                    </span>
                  ) : null}
                </div>

                <SeekBar p={p} />
                <div className="mt-4 grid place-items-center">
                  <Controls p={p} big />
                </div>

                {/* Secondary row: volume + lyrics */}
                <div className="mt-5 flex items-center gap-2">
                  <VolumeControl p={p} className="flex-1" />
                  <button
                    onClick={() => setLyricsOpen(true)}
                    aria-label="Open lyrics"
                    aria-haspopup="dialog"
                    title="Lyrics (L)"
                    className={ICON_BTN}
                  >
                    <MicVocal size={19} />
                  </button>
                </div>

                <LyricsPreview track={t} position={p.position} onOpen={() => setLyricsOpen(true)} />

                <section className="mt-6 flex-1 min-w-0" aria-label="Up next">
                  <Queue p={p} />
                </section>

                <p className="hidden md:block mt-6 text-[11px] text-dim/70">
                  Space play/pause · ← → seek · Shift+← → track · ↑ ↓ volume · M mute · L lyrics · Esc close
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {open && t && lyricsOpen && <FullLyrics track={t} onClose={() => setLyricsOpen(false)} />}
      <SleepTimer p={p} open={sleepOpen} onClose={() => setSleepOpen(false)} />
    </>
  );
}
