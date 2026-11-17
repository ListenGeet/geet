'use client';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Loader2, Lock, Pause, Play } from 'lucide-react';
import { SignUpButton } from '@clerk/nextjs';
import { activeLine } from '@/lib/lyrics';
import { fmtTime } from '@/lib/format';
import type { Lyrics, Track } from '@/lib/types';
import { usePlayer } from '@/lib/player';
import { isSaved } from '@/lib/offline';
import { Cover } from './ui';

const memo = new Map<string, Lyrics>();

/** Loads lyrics for a track (cached per session; saved-offline songs keep their lyrics on the device). */
export function useLyrics(trackId: string | undefined) {
  const [state, setState] = useState<{ id: string; lyrics: Lyrics; loading: boolean }>({
    id: '',
    lyrics: null,
    loading: false,
  });
  useEffect(() => {
    if (!trackId) return;
    if (memo.has(trackId)) {
      setState({ id: trackId, lyrics: memo.get(trackId)!, loading: false });
      return;
    }
    let off = false;
    setState({ id: trackId, lyrics: null, loading: true });
    (async () => {
      let lyrics: Lyrics = null;
      try {
        if (!navigator.onLine && isSaved(trackId)) {
          const raw = localStorage.getItem(`lg_lyrics_${trackId}`);
          lyrics = raw ? (JSON.parse(raw).lyrics ?? null) : null;
        } else {
          const r = await fetch(`/api/lyrics/${trackId}`);
          if (r.ok) {
            lyrics = (await r.json()).lyrics ?? null;
            memo.set(trackId, lyrics);
          }
        }
      } catch {}
      if (!off) setState({ id: trackId, lyrics, loading: false });
    })();
    return () => {
      off = true;
    };
  }, [trackId]);
  return state.id === trackId ? state : { id: trackId ?? '', lyrics: null as Lyrics, loading: !!trackId };
}

/** Small card in the song window: the current line (or the first lines) with the next ones. Tap it for the full lyrics. */
export function LyricsPreview({
  track,
  position,
  onOpen,
}: {
  track: Track;
  position: number;
  onOpen: () => void;
}) {
  const { lyrics, loading } = useLyrics(track.id);
  if (loading)
    return (
      <div className="mt-5 rounded-lg bg-white/[.04] ring-1 ring-white/[.06] px-4 py-4">
        <div className="flex items-center gap-2 text-sm text-dim">
          <Loader2 size={15} className="animate-spin" />
          Loading lyrics…
        </div>
        <div aria-hidden className="mt-4 space-y-2">
          <div className="h-5 w-[86%] rounded bg-white/10" />
          <div className="h-5 w-[66%] rounded bg-white/[.08]" />
          <div className="h-5 w-[76%] rounded bg-white/[.06]" />
        </div>
      </div>
    );
  if (!lyrics?.lines.length)
    return (
      <div className="mt-5 rounded-lg bg-white/[.04] ring-1 ring-white/[.06] px-4 py-4 text-sm text-dim">
        Lyrics aren’t available for this song yet.
      </div>
    );
  const { lines, synced } = lyrics;
  const cur = synced ? Math.max(0, activeLine(lines, position)) : 0;
  const shown = lines.slice(cur, cur + 3);
  return (
    <button
      onClick={onOpen}
      className="mt-5 w-full text-left rounded-lg bg-white/[.06] ring-1 ring-white/10 px-4 py-4 transition hover:bg-white/[.09] active:scale-[.99]"
      aria-label="Open full lyrics"
    >
      <span className="block text-[11px] uppercase tracking-widest text-dim mb-2">Lyrics</span>
      <span
        className="block"
        style={{
          maskImage: 'linear-gradient(to bottom, #000 45%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, #000 45%, transparent 100%)',
        }}
      >
        {shown.map((l, i) => (
          <span
            key={`${cur}-${i}`}
            className={`block text-[17px] leading-snug ${i === 0 && synced ? 'text-mist font-semibold' : 'text-dim'} ${i > 0 ? 'mt-1' : ''}`}
          >
            {l.text || '♪'}
          </span>
        ))}
      </span>
      <span className="mt-3 block text-center text-xs text-accent2">Tap for full lyrics</span>
    </button>
  );
}

/** Full-screen lyrics. Time-synced lyrics highlight the current line, scroll with the song, and tap-to-seek. */
export function FullLyrics({ track, onClose }: { track: Track; onClose: () => void }) {
  const p = usePlayer();
  const { lyrics, loading } = useLyrics(track.id);
  const box = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<(HTMLButtonElement | HTMLParagraphElement | null)[]>([]);
  const manualUntil = useRef(0);
  const synced = !!lyrics?.synced;
  const cur = lyrics && synced ? activeLine(lyrics.lines, p.position) : -1;
  const provider =
    lyrics?.source === 'lrclib'
      ? 'LRCLIB'
      : lyrics?.source === 'manual'
        ? 'Geet contributor'
        : lyrics?.source === 'file'
          ? 'embedded metadata'
          : lyrics?.source;

  useEffect(() => {
    if (!synced || cur < 0 || Date.now() < manualUntil.current) return;
    lineRefs.current[cur]?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [cur, synced]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[55] flex flex-col bg-ink overflow-hidden animate-sheet"
      role="dialog"
      aria-modal="true"
      aria-label={`Lyrics for ${track.title}`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{ background: 'radial-gradient(80% 50% at 50% 0%, rgba(232,176,74,.18), transparent 70%)' }}
      />
      <header className="relative flex items-center gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
        <button
          onClick={onClose}
          aria-label="Close lyrics"
          className="grid place-items-center size-12 rounded-full hover:bg-white/10 transition shrink-0"
        >
          <ChevronDown size={26} />
        </button>
        <Cover id={track.id} has={!!track.cover_path} size={40} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{track.title}</p>
          <p className="truncate text-xs text-dim">{track.artist}</p>
        </div>
      </header>
      <div
        ref={box}
        className="relative flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-6 py-[30vh] touch-pan-y"
        onWheel={() => {
          manualUntil.current = Date.now() + 3500;
        }}
        onTouchMove={() => {
          manualUntil.current = Date.now() + 3500;
        }}
      >
        <div className="mx-auto max-w-xl">
          {loading && (
            <p className="text-dim flex items-center gap-2 justify-center">
              <Loader2 size={16} className="animate-spin" />
              Loading lyrics…
            </p>
          )}
          {!loading && !lyrics?.lines.length && (
            <p className="text-center text-dim">Lyrics aren’t available for this song yet.</p>
          )}
          {!loading && lyrics && !synced && (
            <p className="mb-6 text-center text-xs text-dim">
              These lyrics aren’t time-synced for this song.
            </p>
          )}
          {lyrics?.lines.map((l, i) =>
            synced ? (
              <button
                key={i}
                ref={(el) => {
                  lineRefs.current[i] = el;
                }}
                onClick={() => {
                  if (l.t != null) {
                    manualUntil.current = 0;
                    p.seek(l.t);
                  }
                }}
                className={`block w-full text-left py-2 text-[26px] md:text-3xl leading-tight font-semibold transition-all duration-300 ${i === cur ? 'text-mist scale-100' : i < cur ? 'text-white/25 hover:text-white/50' : 'text-white/45 hover:text-white/70'}`}
              >
                {l.text || '♪'}
              </button>
            ) : (
              <p
                key={i}
                ref={(el) => {
                  lineRefs.current[i] = el;
                }}
                className={`py-1 text-xl leading-relaxed ${l.text ? 'text-mist/90' : 'h-4'}`}
              >
                {l.text}
              </p>
            ),
          )}
          {lyrics?.preview && (
            <div className="mt-8 rounded-lg bg-white/[.06] ring-1 ring-white/10 p-5 text-center">
              <div className="mx-auto mb-3 grid place-items-center size-11 rounded-full bg-accent/15 text-accent">
                <Lock size={20} />
              </div>
              <p className="text-sm text-dim mb-4">
                Sign up free to read the full lyrics, synced with the song.
              </p>
              <SignUpButton mode="modal">
                <button className="btn btn-primary">Sign up free</button>
              </SignUpButton>
            </div>
          )}
          {provider && <p className="mt-10 pb-6 text-center text-xs text-dim">Lyrics by {provider}</p>}
        </div>
      </div>
      <footer className="relative flex items-center gap-3 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-white/[.07] bg-ink/90 backdrop-blur-xl">
        <button
          onClick={p.toggle}
          aria-label={p.playing ? 'Pause' : 'Play'}
          className="grid place-items-center size-11 rounded-full bg-mist text-ink shrink-0"
        >
          {p.loading ? (
            <Loader2 className="animate-spin" size={18} />
          ) : p.playing ? (
            <Pause size={20} fill="currentColor" />
          ) : (
            <Play size={20} fill="currentColor" className="ml-0.5" />
          )}
        </button>
        <span className="text-xs tabular-nums text-dim w-10 text-right">{fmtTime(p.position)}</span>
        <input
          type="range"
          min={0}
          max={p.duration || 1}
          step={0.5}
          value={Math.min(p.position, p.duration || 1)}
          onChange={(e) => p.seek(Number(e.target.value))}
          style={{
            ['--p' as string]: `${(Math.min(p.position, p.duration || 1) / (p.duration || 1)) * 100}%`,
          }}
          aria-label="Seek"
          className="flex-1 min-w-0"
        />
        <span className="text-xs tabular-nums text-dim w-10">{fmtTime(p.duration)}</span>
      </footer>
    </div>
  );
}
