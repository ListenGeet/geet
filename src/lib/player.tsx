'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Track } from './types';
import { api } from './format';
import { isSaved, offlineUrl } from './offline';
import { useApp, useToast } from './app';
import { similarTo } from '@/features/home/recsCache';
import { invalidate } from './query';
import { errMsg } from './errors';

export type Repeat = 'off' | 'all' | 'one';
export type EqState = { preset: string; low: number; mid: number; high: number };
export const EQ_PRESETS: Record<string, Omit<EqState, 'preset'>> = {
  Flat: { low: 0, mid: 0, high: 0 },
  'Bass boost': { low: 8, mid: -1, high: 0 },
  Vocal: { low: -2, mid: 5, high: 2 },
  Bright: { low: -1, mid: 0, high: 7 },
  'Late night': { low: 3, mid: -2, high: -3 },
};

type PlayerApi = {
  queue: Track[];
  index: number;
  current: Track | null;
  playing: boolean;
  position: number;
  duration: number;
  shuffle: boolean;
  repeat: Repeat;
  volume: number;
  eq: EqState;
  eqAvailable: boolean;
  loading: boolean;
  previewOnly: boolean;
  limitMsg: string | null;
  play(tracks: Track[], start?: number): void;
  toggle(): void;
  next(): void;
  prev(): void;
  seek(s: number): void;
  addToQueue(t: Track): void;
  playNext(t: Track): void;
  removeFromQueue(i: number): void;
  jumpTo(i: number): void;
  toggleShuffle(): void;
  cycleRepeat(): void;
  setVolume(volume: number): void;
  setEq(e: Partial<EqState>): void;
  signInPrompt: boolean;
  closePrompt(): void;
  /** Auto-queue: when the queue runs out, similar songs are added (signed-in people only). `autoFrom` is where those songs start in the queue. */
  autoplay: boolean;
  setAutoplay(on: boolean): void;
  autoFrom: number | null;
  /** The full-screen "Now playing" window (banner + controls). Opened when a song is clicked. */
  fullOpen: boolean;
  openPlayer(): void;
  closePlayer(): void;
  /** Used by jams: load one track at a position and set playing state; and take over the "ended" event. */
  syncTo(t: Track, startSec: number, playing: boolean): Promise<void>;
  setEndedHandler(fn: (() => void) | null): void;
  getPosition(): number;
  pause(): void;
  resume(): void;
};
const Ctx = createContext<PlayerApi | null>(null);
export const usePlayer = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('PlayerProvider missing');
  return c;
};

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const { signedIn, ready, sb, uid } = useApp();
  const toast = useToast();
  const audio = useRef<HTMLAudioElement | null>(null);
  const pre = useRef<HTMLAudioElement | null>(null);
  const urls = useRef(new Map<string, { url: string; exp: number }>());
  const played = useRef(new Set<number>());
  const history = useRef<number[]>([]);
  const endedHandler = useRef<(() => void) | null>(null);
  const wa = useRef<{
    ctx: AudioContext;
    low: BiquadFilterNode;
    mid: BiquadFilterNode;
    high: BiquadFilterNode;
  } | null>(null);
  const noCors = useRef(false);
  const resumeAt = useRef<number | null>(null); // set when a previous session was restored but no audio is loaded yet
  const lastLogged = useRef<{ id: string; at: number } | null>(null);
  /** The play being listened to right now, for skip / completion tracking. */
  const cur = useRef<{
    id: string | null;
    listened: number;
    last: number | null;
    sent: number;
    pending: ((id: string) => void) | null;
  } | null>(null);
  const extending = useRef(false);
  const autoplayRef = useRef(true);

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
  const [fullOpen, setFullOpen] = useState(false);
  const [autoplay, setAutoplayState] = useState(true);
  const [autoFrom, setAutoFrom] = useState<number | null>(null);

  // Refs mirror state so event handlers never see stale values.
  const S = useRef({ queue, index, shuffle, repeat, signedIn, uid });
  S.current = { queue, index, shuffle, repeat, signedIn, uid };
  const eqRef = useRef(eq);
  eqRef.current = eq;
  /** Guests get a 40 s preview, except for songs saved on this device. */
  const limited = () => !S.current.signedIn && !isSaved(S.current.queue[S.current.index]?.id ?? '');

  const current = index >= 0 ? (queue[index] ?? null) : null;

  // ───────── audio setup
  useEffect(() => {
    const a = new Audio();
    a.preload = 'auto';
    a.crossOrigin = 'anonymous';
    audio.current = a;
    const p = new Audio();
    p.preload = 'auto';
    p.crossOrigin = 'anonymous';
    pre.current = p;
    const onTime = () => {
      setPosition(a.currentTime);
      const c = cur.current; // listened time: normal progress only, so seeking does not count
      if (c) {
        if (c.last !== null && a.currentTime > c.last && a.currentTime - c.last < 2)
          c.listened += a.currentTime - c.last;
        c.last = a.currentTime;
      }
      if (limited() && a.currentTime >= 39.6) endGuestPreview();
    };
    const onMeta = () => setDuration(a.duration || 0);
    const onEnd = () => {
      finishPlay('ended');
      if (limited()) return endGuestPreview();
      if (endedHandler.current) return endedHandler.current();
      advance(true);
    };
    const onErr = () => {
      // Retry once without CORS: playback keeps working, the EQ is just unavailable.
      if (a.crossOrigin && !noCors.current && a.src && !a.src.startsWith(location.origin)) {
        noCors.current = true;
        setEqAvailable(false);
        const t = a.currentTime;
        a.removeAttribute('crossorigin');
        a.crossOrigin = null;
        a.load();
        a.currentTime = t;
        a.play().catch(() => {});
      } else {
        cur.current = null;
        setLoading(false);
        setPlaying(false);
        toast('That track couldn’t be played. Skipping may help.', 'error');
      }
    };
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('loadedmetadata', onMeta);
    a.addEventListener('ended', onEnd);
    a.addEventListener('error', onErr);
    a.addEventListener('play', () => setPlaying(true));
    a.addEventListener('pause', () => setPlaying(false));
    a.addEventListener('waiting', () => setLoading(true));
    a.addEventListener('playing', () => setLoading(false));
    a.addEventListener('canplay', () => setLoading(false));
    return () => {
      a.pause();
      a.src = '';
      p.src = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function endGuestPreview() {
    const a = audio.current!;
    a.pause();
    setSignInPrompt(true);
  }

  function ensureGraph() {
    if (wa.current || noCors.current || !audio.current) return;
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      // Phones can suspend the audio graph when the screen locks; wake it again so music keeps playing.
      ctx.onstatechange = () => {
        if (ctx.state !== 'running' && audio.current && !audio.current.paused) ctx.resume().catch(() => {});
      };
      const src = ctx.createMediaElementSource(audio.current);
      const low = ctx.createBiquadFilter();
      low.type = 'lowshelf';
      low.frequency.value = 150;
      const mid = ctx.createBiquadFilter();
      mid.type = 'peaking';
      mid.frequency.value = 1000;
      mid.Q.value = 0.9;
      const high = ctx.createBiquadFilter();
      high.type = 'highshelf';
      high.frequency.value = 6000;
      src.connect(low);
      low.connect(mid);
      mid.connect(high);
      high.connect(ctx.destination);
      wa.current = { ctx, low, mid, high };
    } catch {
      setEqAvailable(false);
    }
  }
  useEffect(() => {
    const g = wa.current;
    if (!g) return;
    g.low.gain.value = eq.low;
    g.mid.gain.value = eq.mid;
    g.high.gain.value = eq.high;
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
    const a = audio.current!;
    setLoading(true);
    setLimitMsg(null);
    finishPlay('switch'); // the previous song stops here: completed, partial or skipped
    try {
      const cached = urls.current.get(t.id);
      let url: string;
      if (cached && cached.exp > Date.now() && !isSaved(t.id)) {
        url = cached.url; // preloaded: count the play in the background, keep the warm URL
        if (S.current.signedIn)
          api(`/api/stream/${t.id}?count=1`).catch((e) => {
            a.pause();
            setLimitMsg(e.message);
            toast(e.message, 'error');
          });
      } else url = await resolve(t, true);
      setPreviewOnly(!S.current.signedIn && !isSaved(t.id));
      a.src = url;
      setPosition(startSec);
      setDuration(t.duration_s || 0);
      if (startSec > 0) a.currentTime = startSec;
      // The equalizer graph is only built once someone touches the EQ: plain <audio> is the most reliable way to keep playing in the background.
      if (eqRef.current.low || eqRef.current.mid || eqRef.current.high) ensureGraph();
      if (wa.current && wa.current.ctx.state !== 'running') await wa.current.ctx.resume().catch(() => {});
      if (autoplay) {
        await a.play();
        recordPlay(t);
      }
      resumeAt.current = null;
      preloadNext();
      maybeExtend();
    } catch (e: unknown) {
      setLoading(false);
      setPlaying(false);
      if (/limit/i.test(errMsg(e))) setLimitMsg(errMsg(e));
      toast(errMsg(e, 'Could not play that track.'), 'error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Listening history (signed-in users, saved to the database). The same song twice within 30 s counts once. */
  function recordPlay(t: Track) {
    const u = S.current.uid;
    if (!u || !S.current.signedIn) return;
    const last = lastLogged.current;
    if (last && last.id === t.id && Date.now() - last.at < 30_000) return;
    lastLogged.current = { id: t.id, at: Date.now() };
    const c = {
      id: null as string | null,
      listened: 0,
      last: null as number | null,
      sent: -99,
      pending: null as ((id: string) => void) | null,
    };
    cur.current = c;
    sb.from('play_history')
      .insert({ user_id: u, track_id: t.id })
      .select('id')
      .single()
      .then(
        (r) => {
          c.id = (r.data?.id as string | undefined) ?? null;
          invalidate('history:', { refetch: false });
          if (c.id && c.pending) c.pending(c.id);
        },
        () => {},
      );
  }

  /**
   * Tell the server how the current play ended, so it can tell a completed song from a skip (see /api/recommendations/feedback).
   * 'ended' = played to the end, 'switch' = moved to another song, 'hide' = page hidden (progress only, never a skip).
   */
  function finishPlay(reason: 'ended' | 'switch' | 'hide') {
    const c = cur.current;
    if (!c) return;
    const listened = Math.round(c.listened);
    if (reason === 'hide') {
      if (!c.id || listened - c.sent < 5) return;
      c.sent = listened;
    } else cur.current = null;
    const send = (id: string) => {
      fetch('/api/recommendations/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, listened_s: listened, reason }),
        keepalive: true,
      }).catch(() => {});
    };
    if (c.id) send(c.id);
    else c.pending = send; // the row id may still be on its way
  }

  /** Auto-queue: add songs that fit the current one when the queue is about to run out. Returns true if songs were added. */
  async function extendQueue(): Promise<boolean> {
    const { queue, index, signedIn } = S.current;
    if (!signedIn || !autoplayRef.current || endedHandler.current || extending.current) return false;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
    const seed = queue[index];
    if (!seed) return false;
    extending.current = true;
    let stale = false;
    try {
      const more = await similarTo(
        seed.id,
        queue.map((t) => t.id),
        10,
      );
      if (S.current.queue[S.current.index]?.id !== seed.id) {
        stale = true;
        return false;
      } // moved on while the request was in flight
      if (!more.length) return false;
      const start = S.current.queue.length;
      const q = [...S.current.queue, ...more.map(({ reason: _r, ...t }) => t as Track)];
      S.current.queue = q;
      setQueue(q);
      setAutoFrom((f) => f ?? start);
      return true;
    } catch {
      return false;
    } finally {
      extending.current = false;
      if (stale) maybeExtend();
    }
  }
  function maybeExtend() {
    if (peekNext() < 0)
      extendQueue().then((added) => {
        if (added) preloadNext();
      });
  }

  function peekNext(): number {
    const { queue, index, shuffle, repeat } = S.current;
    if (!queue.length) return -1;
    if (shuffle) {
      const left = queue.map((_, i) => i).filter((i) => !played.current.has(i) && i !== index);
      return left.length ? left[Math.floor(Math.random() * left.length)] : repeat === 'all' ? 0 : -1;
    }
    if (index + 1 < queue.length) return index + 1;
    return repeat === 'all' ? 0 : -1;
  }
  const nextPick = useRef(-1);
  function preloadNext() {
    const n = peekNext();
    nextPick.current = n;
    const t = S.current.queue[n];
    if (!t || !pre.current) return;
    resolve(t, false)
      .then((u) => {
        if (pre.current && !isSaved(t.id)) {
          pre.current.src = u;
          pre.current.load();
        }
      })
      .catch(() => {});
  }

  function go(i: number, pushHistory = true) {
    const { index: cur } = S.current;
    if (pushHistory && cur >= 0) history.current.push(cur);
    played.current.add(i);
    setIndex(i);
    S.current.index = i;
    startTrack(S.current.queue[i]);
  }
  function advance(auto: boolean) {
    const { repeat, index } = S.current;
    if (auto && repeat === 'one') {
      audio.current!.currentTime = 0;
      audio.current!.play();
      return;
    }
    const n = nextPick.current >= 0 && auto ? nextPick.current : peekNext();
    if (n < 0) {
      extendQueue().then((added) => {
        const m = added ? peekNext() : -1;
        if (m >= 0) go(m);
        else setPlaying(false);
      });
      return;
    }
    if (n === 0 && index === S.current.queue.length - 1) played.current.clear();
    go(n);
  }

  // ───────── public API
  const play = useCallback(
    (tracks: Track[], start = 0) => {
      if (!tracks.length) return;
      played.current = new Set([start]);
      history.current = [];
      S.current.queue = tracks;
      S.current.index = start;
      setQueue(tracks);
      setIndex(start);
      setSignInPrompt(false);
      setAutoFrom(null);
      startTrack(tracks[start]);
    },
    [startTrack],
  );
  const toggle = useCallback(() => {
    const a = audio.current!;
    if (!a.src) {
      // restored from the last session: load the song now, from where it stopped
      const { queue, index } = S.current;
      const t = queue[index];
      if (t) startTrack(t, resumeAt.current ?? 0);
      return;
    }
    if (a.paused) {
      wa.current?.ctx.resume().catch(() => {});
      a.play().catch(() => {});
    } else a.pause();
  }, [startTrack]);
  const next = useCallback(() => advance(false), []); // eslint-disable-line react-hooks/exhaustive-deps
  const prev = useCallback(() => {
    const a = audio.current!;
    if (a.currentTime > 3 || !history.current.length) {
      a.currentTime = 0;
      return;
    }
    const i = history.current.pop()!;
    go(i, false);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const seek = useCallback((s: number) => {
    const a = audio.current!;
    if (limited()) s = Math.min(s, 39);
    a.currentTime = s;
    setPosition(s);
  }, []);
  const addToQueue = useCallback(
    (t: Track) => {
      setQueue((q) => (q.length ? [...q, t] : q));
      if (!S.current.queue.length) play([t]);
      else toast('Added to queue', 'ok');
    },
    [play, toast],
  );
  const playNext = useCallback(
    (t: Track) => {
      const { queue, index } = S.current;
      if (!queue.length) return play([t]);
      const q = [...queue];
      q.splice(index + 1, 0, t);
      S.current.queue = q;
      setQueue(q);
      setAutoFrom((f) => (f !== null && index + 1 <= f ? f + 1 : f));
      toast('Playing next', 'ok');
      preloadNext();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [play, toast],
  );
  const removeFromQueue = useCallback((i: number) => {
    const { queue, index } = S.current;
    if (i === index) return;
    const q = queue.filter((_, k) => k !== i);
    const ni = i < index ? index - 1 : index;
    S.current.queue = q;
    S.current.index = ni;
    setQueue(q);
    setIndex(ni);
    setAutoFrom((f) => (f !== null && i < f ? f - 1 : f));
  }, []);
  const openPlayer = useCallback(() => setFullOpen(true), []);
  const closePlayer = useCallback(() => setFullOpen(false), []);
  const jumpTo = useCallback((i: number) => go(i), []); // eslint-disable-line react-hooks/exhaustive-deps
  const toggleShuffle = useCallback(() => {
    setShuffle((s) => {
      played.current = new Set(S.current.index >= 0 ? [S.current.index] : []);
      return !s;
    });
    setTimeout(preloadNext, 0);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const cycleRepeat = useCallback(
    () => setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off')),
    [],
  );
  const setVolume = useCallback((value: number) => {
    const next = Math.max(0, Math.min(1, value));
    if (audio.current) audio.current.volume = next;
    setVolumeState(next);
  }, []);
  const setEq = useCallback((e: Partial<EqState>) => {
    ensureGraph();
    wa.current?.ctx.resume().catch(() => {}); // called from a tap, so the browser allows the audio graph to start
    setEqState((s) => {
      if (e.preset && EQ_PRESETS[e.preset]) return { preset: e.preset, ...EQ_PRESETS[e.preset] };
      return { ...s, ...e, preset: 'Custom' };
    });
  }, []);

  const setAutoplay = useCallback((on: boolean) => {
    autoplayRef.current = on;
    setAutoplayState(on);
    try {
      localStorage.setItem('lg_autoplay', on ? '1' : '0');
    } catch {}
    if (on) maybeExtend();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    try {
      if (localStorage.getItem('lg_autoplay') === '0') {
        autoplayRef.current = false;
        setAutoplayState(false);
      }
    } catch {}
  }, []);

  const syncTo = useCallback(
    async (t: Track, startSec: number, shouldPlay: boolean) => {
      const a = audio.current!;
      const same = S.current.queue[S.current.index]?.id === t.id && a.src;
      if (!same) {
        S.current.queue = [t];
        S.current.index = 0;
        setQueue([t]);
        setIndex(0);
        setAutoFrom(null);
        await startTrack(t, startSec, shouldPlay);
        return;
      }
      if (Math.abs(a.currentTime - startSec) > 1.2) a.currentTime = startSec;
      if (shouldPlay && a.paused) a.play().catch(() => {});
      else if (!shouldPlay && !a.paused) a.pause();
    },
    [startTrack],
  );
  const setEndedHandler = useCallback((fn: (() => void) | null) => {
    endedHandler.current = fn;
  }, []);
  const getPosition = useCallback(() => audio.current?.currentTime ?? 0, []);
  const pause = useCallback(() => audio.current?.pause(), []);
  const resume = useCallback(() => {
    audio.current?.play().catch(() => {});
  }, []);

  // ───────── Media Session (lock screen controls)
  useEffect(() => {
    if (!('mediaSession' in navigator) || !current) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.title,
      artist: current.artist,
      album: current.album,
      artwork: current.cover_path
        ? [{ src: `${location.origin}/api/cover/${current.id}`, sizes: '400x400', type: 'image/jpeg' }]
        : [],
    });
  }, [current]);
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    const set = (a: MediaSessionAction, h: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(a, h);
      } catch {}
    };
    set('play', () => {
      audio.current?.play();
    });
    set('pause', () => audio.current?.pause());
    set('previoustrack', prev);
    set('nexttrack', next);
    set('seekto', (d) => {
      if (d.seekTime != null) seek(d.seekTime);
    });
    set('seekbackward', () => seek(Math.max(0, (audio.current?.currentTime ?? 0) - 10)));
    set('seekforward', () => seek((audio.current?.currentTime ?? 0) + 10));
  }, [prev, next, seek]);
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
    if (duration && Number.isFinite(duration)) {
      try {
        navigator.mediaSession.setPositionState({
          duration,
          position: Math.min(position, duration),
          playbackRate: 1,
        });
      } catch {}
    }
  }, [playing, duration, Math.floor(position / 5)]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (ready && signedIn) setSignInPrompt(false);
  }, [ready, signedIn]);
  useEffect(() => {
    if (index < 0) setFullOpen(false);
  }, [index]);

  // ───────── Keep playing in the background + remember what was playing
  useEffect(() => {
    const wake = () => {
      const g = wa.current;
      if (g && g.ctx.state !== 'running') g.ctx.resume().catch(() => {});
    };
    const onVis = () => {
      if (document.visibilityState === 'visible') wake();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pageshow', wake);
    window.addEventListener('focus', wake);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pageshow', wake);
      window.removeEventListener('focus', wake);
    };
  }, []);
  useEffect(() => {
    // Restore the last queue (paused). Pressing play continues the song from where it stopped, even after the browser was closed.
    try {
      const raw = localStorage.getItem('lg_player');
      if (!raw) return;
      const s = JSON.parse(raw) as {
        queue: Track[];
        index: number;
        position: number;
        shuffle?: boolean;
        repeat?: Repeat;
        volume?: number;
      };
      if (!Array.isArray(s.queue) || !s.queue.length || !(s.index >= 0 && s.index < s.queue.length)) return;
      S.current.queue = s.queue;
      S.current.index = s.index;
      setQueue(s.queue);
      setIndex(s.index);
      setPosition(s.position || 0);
      setDuration(s.queue[s.index].duration_s || 0);
      resumeAt.current = s.position || 0;
      if (s.repeat) setRepeat(s.repeat);
      if (typeof s.shuffle === 'boolean') setShuffle(s.shuffle);
      if (typeof s.volume === 'number') {
        setVolumeState(s.volume);
        if (audio.current) audio.current.volume = s.volume;
      }
    } catch {}
  }, []);
  useEffect(() => {
    const save = () => {
      const { queue, index, shuffle, repeat } = S.current;
      const a = audio.current;
      if (!queue.length || index < 0) return;
      const position = a && a.src ? a.currentTime : (resumeAt.current ?? 0);
      try {
        localStorage.setItem(
          'lg_player',
          JSON.stringify({
            queue: queue.slice(0, 200),
            index,
            position,
            shuffle,
            repeat,
            volume: a?.volume ?? 1,
          }),
        );
      } catch {}
    };
    const timer = setInterval(save, 5000);
    const onHide = () => {
      if (document.visibilityState === 'hidden') {
        save();
        finishPlay('hide');
      }
    };
    const onPageHide = () => {
      save();
      finishPlay('hide');
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, []);

  const value: PlayerApi = useMemo(
    () => ({
      queue,
      index,
      current,
      playing,
      position,
      duration,
      shuffle,
      repeat,
      volume,
      eq,
      eqAvailable,
      loading,
      previewOnly,
      limitMsg,
      play,
      toggle,
      next,
      prev,
      seek,
      addToQueue,
      playNext,
      removeFromQueue,
      jumpTo,
      toggleShuffle,
      cycleRepeat,
      setVolume,
      setEq,
      autoplay,
      setAutoplay,
      autoFrom,
      signInPrompt,
      closePrompt: () => setSignInPrompt(false),
      syncTo,
      setEndedHandler,
      getPosition,
      pause,
      resume,
      fullOpen,
      openPlayer,
      closePlayer,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      queue,
      index,
      current,
      playing,
      position,
      duration,
      shuffle,
      repeat,
      volume,
      eq,
      eqAvailable,
      loading,
      previewOnly,
      limitMsg,
      signInPrompt,
      fullOpen,
      autoplay,
      autoFrom,
    ],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
