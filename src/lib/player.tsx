'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Track } from './types';
import { api } from './format';
import { isSaved, offlineUrl } from './offline';
import { useApp, useToast } from './app';

export type Repeat = 'off' | 'all' | 'one';
export type EqState = { preset: string; low: number; mid: number; high: number };
export const EQ_PRESETS: Record<string, Omit<EqState, 'preset'>> = {
  Flat: { low: 0, mid: 0, high: 0 }, 'Bass boost': { low: 8, mid: -1, high: 0 }, Vocal: { low: -2, mid: 5, high: 2 },
  Bright: { low: -1, mid: 0, high: 7 }, 'Late night': { low: 3, mid: -2, high: -3 },
};

type PlayerApi = {
  queue: Track[]; index: number; current: Track | null; playing: boolean; position: number; duration: number;
  shuffle: boolean; repeat: Repeat; volume: number; eq: EqState; eqAvailable: boolean; loading: boolean; previewOnly: boolean; limitMsg: string | null;
  play(tracks: Track[], start?: number): void; toggle(): void; next(): void; prev(): void; seek(s: number): void;
  addToQueue(t: Track): void; playNext(t: Track): void; removeFromQueue(i: number): void; jumpTo(i: number): void;
  toggleShuffle(): void; cycleRepeat(): void; setVolume(volume: number): void; setEq(e: Partial<EqState>): void;
  signInPrompt: boolean; closePrompt(): void;
  /** Used by jams: load one track at a position and set playing state; and take over the "ended" event. */
  syncTo(t: Track, startSec: number, playing: boolean): Promise<void>;
  setEndedHandler(fn: (() => void) | null): void;
  getPosition(): number;
  pause(): void; resume(): void;
};
const Ctx = createContext<PlayerApi | null>(null);
export const usePlayer = () => { const c = useContext(Ctx); if (!c) throw new Error('PlayerProvider missing'); return c; };

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const { signedIn, ready } = useApp();
  const toast = useToast();
  const audio = useRef<HTMLAudioElement | null>(null);
  const pre = useRef<HTMLAudioElement | null>(null);
  const urls = useRef(new Map<string, { url: string; exp: number }>());
  const played = useRef(new Set<number>());
  const history = useRef<number[]>([]);
  const endedHandler = useRef<(() => void) | null>(null);
  const wa = useRef<{ ctx: AudioContext; low: BiquadFilterNode; mid: BiquadFilterNode; high: BiquadFilterNode } | null>(null);
  const noCors = useRef(false);

  const [queue, setQueue] = useState<Track[]>([]);
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loading, setLoading] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<Repeat>('off');
  const [volume, setVolumeState] = useState(1);
  const [eq, setEqState] = useState<EqState>({ preset: 'Flat', ...EQ_PRESETS.Flat });
  const [eqAvailable, setEqAvailable] = useState(true);
  const [limitMsg, setLimitMsg] = useState<string | null>(null);
  const [signInPrompt, setSignInPrompt] = useState(false);
  const [previewOnly, setPreviewOnly] = useState(false);

  // Refs mirror state so event handlers never see stale values.
  const S = useRef({ queue, index, shuffle, repeat, signedIn });
  S.current = { queue, index, shuffle, repeat, signedIn };

  const current = index >= 0 ? queue[index] ?? null : null;

  // ───────── audio setup
  useEffect(() => {
    const a = new Audio(); a.preload = 'auto'; a.crossOrigin = 'anonymous'; audio.current = a;
    const p = new Audio(); p.preload = 'auto'; p.crossOrigin = 'anonymous'; pre.current = p;
    const onTime = () => {
      setPosition(a.currentTime);
      if (!S.current.signedIn && a.currentTime >= 39.6) endGuestPreview();
    };
    const onMeta = () => setDuration(a.duration || 0);
    const onEnd = () => { if (!S.current.signedIn) return endGuestPreview(); if (endedHandler.current) return endedHandler.current(); advance(true); };
    const onErr = () => {
      // Retry once without CORS: playback keeps working, the EQ is just unavailable.
      if (a.crossOrigin && !noCors.current && a.src && !a.src.startsWith(location.origin)) {
        noCors.current = true; setEqAvailable(false); const t = a.currentTime; a.removeAttribute('crossorigin'); a.crossOrigin = null; a.load(); a.currentTime = t; a.play().catch(() => {});
      } else { setLoading(false); setPlaying(false); toast('That track couldn’t be played. Skipping may help.', 'error'); }
    };
    a.addEventListener('timeupdate', onTime); a.addEventListener('loadedmetadata', onMeta); a.addEventListener('ended', onEnd); a.addEventListener('error', onErr);
    a.addEventListener('play', () => setPlaying(true)); a.addEventListener('pause', () => setPlaying(false));
    a.addEventListener('waiting', () => setLoading(true)); a.addEventListener('playing', () => setLoading(false)); a.addEventListener('canplay', () => setLoading(false));
    return () => { a.pause(); a.src = ''; p.src = ''; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function endGuestPreview() {
    const a = audio.current!; a.pause(); setSignInPrompt(true);
  }

  function ensureGraph() {
    if (wa.current || noCors.current || !audio.current) return;
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const src = ctx.createMediaElementSource(audio.current);
      const low = ctx.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 150;
      const mid = ctx.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 1000; mid.Q.value = 0.9;
      const high = ctx.createBiquadFilter(); high.type = 'highshelf'; high.frequency.value = 6000;
      src.connect(low); low.connect(mid); mid.connect(high); high.connect(ctx.destination);
      wa.current = { ctx, low, mid, high };
    } catch { setEqAvailable(false); }
  }
  useEffect(() => {
    const g = wa.current; if (!g) return;
    g.low.gain.value = eq.low; g.mid.gain.value = eq.mid; g.high.gain.value = eq.high;
  }, [eq, playing]);

  // ───────── resolve + start a track
  async function resolve(t: Track, count: boolean): Promise<string> {
    if (isSaved(t.id)) return offlineUrl(t.id);
    const hit = urls.current.get(t.id);
    if (hit && hit.exp > Date.now() && !count) return hit.url;
    const r = await api<{ url: string; kind: string }>(`/api/stream/${t.id}${count ? '?count=1' : ''}`);
    urls.current.set(t.id, { url: r.url, exp: Date.now() + 100 * 60_000 });
    return r.url;
  }

  const startTrack = useCallback(async (t: Track, startSec = 0, autoplay = true) => {
    const a = audio.current!; setLoading(true); setLimitMsg(null);
    try {
      const cached = urls.current.get(t.id);
      let url: string;
      if (cached && cached.exp > Date.now() && !isSaved(t.id)) {
        url = cached.url; // preloaded: count the play in the background, keep the warm URL
        if (S.current.signedIn) api(`/api/stream/${t.id}?count=1`).catch((e) => { a.pause(); setLimitMsg(e.message); toast(e.message, 'error'); });
      } else url = await resolve(t, true);
      setPreviewOnly(!S.current.signedIn);
      a.src = url; setPosition(startSec); setDuration(t.duration_s || 0);
      if (startSec > 0) a.currentTime = startSec;
      ensureGraph(); if (wa.current?.ctx.state === 'suspended') await wa.current.ctx.resume();
      if (autoplay) await a.play();
      preloadNext();
    } catch (e: any) {
      setLoading(false); setPlaying(false);
      if (/limit/i.test(e.message)) setLimitMsg(e.message);
      toast(e.message || 'Could not play that track.', 'error');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function peekNext(): number {
    const { queue, index, shuffle, repeat } = S.current;
    if (!queue.length) return -1;
    if (shuffle) { const left = queue.map((_, i) => i).filter((i) => !played.current.has(i) && i !== index); return left.length ? left[Math.floor(Math.random() * left.length)] : repeat === 'all' ? 0 : -1; }
    if (index + 1 < queue.length) return index + 1;
    return repeat === 'all' ? 0 : -1;
  }
  const nextPick = useRef(-1);
  function preloadNext() {
    const n = peekNext(); nextPick.current = n;
    const t = S.current.queue[n]; if (!t || !pre.current) return;
    resolve(t, false).then((u) => { if (pre.current && !isSaved(t.id)) { pre.current.src = u; pre.current.load(); } }).catch(() => {});
  }

  function go(i: number, pushHistory = true) {
    const { index: cur } = S.current;
    if (pushHistory && cur >= 0) history.current.push(cur);
    played.current.add(i); setIndex(i); S.current.index = i;
    startTrack(S.current.queue[i]);
  }
  function advance(auto: boolean) {
    const { repeat, index } = S.current;
    if (auto && repeat === 'one') { audio.current!.currentTime = 0; audio.current!.play(); return; }
    const n = nextPick.current >= 0 && auto ? nextPick.current : peekNext();
    if (n < 0) { setPlaying(false); return; }
    if (n === 0 && index === S.current.queue.length - 1) played.current.clear();
    go(n);
  }

  // ───────── public API
  const play = useCallback((tracks: Track[], start = 0) => {
    if (!tracks.length) return;
    played.current = new Set([start]); history.current = [];
    S.current.queue = tracks; S.current.index = start;
    setQueue(tracks); setIndex(start); setSignInPrompt(false);
    startTrack(tracks[start]);
  }, [startTrack]);
  const toggle = useCallback(() => { const a = audio.current!; if (!a.src) return; if (a.paused) { wa.current?.ctx.resume(); a.play().catch(() => {}); } else a.pause(); }, []);
  const next = useCallback(() => advance(false), []); // eslint-disable-line react-hooks/exhaustive-deps
  const prev = useCallback(() => {
    const a = audio.current!;
    if (a.currentTime > 3 || !history.current.length) { a.currentTime = 0; return; }
    const i = history.current.pop()!; go(i, false);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const seek = useCallback((s: number) => { const a = audio.current!; if (!S.current.signedIn) s = Math.min(s, 39); a.currentTime = s; setPosition(s); }, []);
  const addToQueue = useCallback((t: Track) => { setQueue((q) => (q.length ? [...q, t] : q)); if (!S.current.queue.length) play([t]); else toast('Added to queue', 'ok'); }, [play, toast]);
  const playNext = useCallback((t: Track) => {
    const { queue, index } = S.current;
    if (!queue.length) return play([t]);
    const q = [...queue]; q.splice(index + 1, 0, t); S.current.queue = q; setQueue(q); toast('Playing next', 'ok'); preloadNext();
  }, [play, toast]); // eslint-disable-line react-hooks/exhaustive-deps
  const removeFromQueue = useCallback((i: number) => {
    const { queue, index } = S.current; if (i === index) return;
    const q = queue.filter((_, k) => k !== i); const ni = i < index ? index - 1 : index;
    S.current.queue = q; S.current.index = ni; setQueue(q); setIndex(ni);
  }, []);
  const jumpTo = useCallback((i: number) => go(i), []); // eslint-disable-line react-hooks/exhaustive-deps
  const toggleShuffle = useCallback(() => { setShuffle((s) => { played.current = new Set(S.current.index >= 0 ? [S.current.index] : []); return !s; }); setTimeout(preloadNext, 0); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const cycleRepeat = useCallback(() => setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off')), []);
  const setVolume = useCallback((value: number) => {
    const next = Math.max(0, Math.min(1, value));
    if (audio.current) audio.current.volume = next;
    setVolumeState(next);
  }, []);
  const setEq = useCallback((e: Partial<EqState>) => setEqState((s) => {
    if (e.preset && EQ_PRESETS[e.preset]) return { preset: e.preset, ...EQ_PRESETS[e.preset] };
    return { ...s, ...e, preset: 'Custom' };
  }), []);

  const syncTo = useCallback(async (t: Track, startSec: number, shouldPlay: boolean) => {
    const a = audio.current!;
    const same = S.current.queue[S.current.index]?.id === t.id && a.src;
    if (!same) { S.current.queue = [t]; S.current.index = 0; setQueue([t]); setIndex(0); await startTrack(t, startSec, shouldPlay); return; }
    if (Math.abs(a.currentTime - startSec) > 1.2) a.currentTime = startSec;
    if (shouldPlay && a.paused) a.play().catch(() => {}); else if (!shouldPlay && !a.paused) a.pause();
  }, [startTrack]);
  const setEndedHandler = useCallback((fn: (() => void) | null) => { endedHandler.current = fn; }, []);
  const getPosition = useCallback(() => audio.current?.currentTime ?? 0, []);
  const pause = useCallback(() => audio.current?.pause(), []);
  const resume = useCallback(() => { audio.current?.play().catch(() => {}); }, []);

  // ───────── Media Session (lock screen controls)
  useEffect(() => {
    if (!('mediaSession' in navigator) || !current) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.title, artist: current.artist, album: current.album,
      artwork: current.cover_path ? [{ src: `/api/cover/${current.id}`, sizes: '400x400', type: 'image/jpeg' }] : [],
    });
  }, [current]);
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    const set = (a: MediaSessionAction, h: MediaSessionActionHandler | null) => { try { ms.setActionHandler(a, h); } catch {} };
    set('play', () => { audio.current?.play(); }); set('pause', () => audio.current?.pause());
    set('previoustrack', prev); set('nexttrack', next);
    set('seekto', (d) => { if (d.seekTime != null) seek(d.seekTime); });
    set('seekbackward', () => seek(Math.max(0, (audio.current?.currentTime ?? 0) - 10)));
    set('seekforward', () => seek((audio.current?.currentTime ?? 0) + 10));
  }, [prev, next, seek]);
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
    if (duration && Number.isFinite(duration)) { try { navigator.mediaSession.setPositionState({ duration, position: Math.min(position, duration), playbackRate: 1 }); } catch {} }
  }, [playing, duration, Math.floor(position / 5)]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (ready && signedIn) setSignInPrompt(false); }, [ready, signedIn]);

  const value: PlayerApi = useMemo(() => ({
    queue, index, current, playing, position, duration, shuffle, repeat, volume, eq, eqAvailable, loading, previewOnly, limitMsg,
    play, toggle, next, prev, seek, addToQueue, playNext, removeFromQueue, jumpTo, toggleShuffle, cycleRepeat, setVolume, setEq,
    signInPrompt, closePrompt: () => setSignInPrompt(false), syncTo, setEndedHandler, getPosition, pause, resume,
  }), [queue, index, current, playing, position, duration, shuffle, repeat, volume, eq, eqAvailable, loading, previewOnly, limitMsg, signInPrompt]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
