import type { JamIntent } from './engineTypes';
import TrackPlayer, {
  AppKilledPlaybackBehavior,
  Capability,
  Event,
  RepeatMode as NativeRepeat,
  State,
  type AddTrack,
} from 'react-native-track-player';
import { createAudioPlayer } from 'expo-audio';
import { PermissionsAndroid, Platform } from 'react-native';
import { ApiError, assetUrl, isNetworkError, type Api, type Track } from '@/api';
import { MediaPassManager, fullTrackUrl, mediaUrl, trackMediaKey } from '@geet/shared';
import type { GateReason } from '@/auth/gate';
import type { StringKey } from '@/i18n';
import { kv } from '@/lib/kv';
import { localItem } from '@/offline/store';
import { isPlayableMediaUrl, shouldPreload, type PlayGrant } from './grant';
import {
  decideLog,
  enqueueHistory,
  isHistoryEntry,
  type HistoryEntry,
  type Outcome,
} from './history';
import { PREVIEW_LIMIT_MS, clampSeek, previewPhase } from './preview';
import * as Q from './queue';
import { sleepDeadline, type SleepOption } from './sleepTimer';
import { usePlayerStore } from './store';

/**
 * The playback engine: one object that owns react-native-track-player, the logical queue,
 * guest preview enforcement, URL refresh, next-track preload, play-history logging and the
 * sleep timer. Screens never touch TrackPlayer directly; they call these functions and read
 * `usePlayerStore`. Ported behaviour: apps/web/src/components/player/PlayerProvider.tsx.
 */
export interface EngineContext {
  api: Api;
  signedIn: boolean;
  autoplaySimilar: boolean;
  openGate: (reason: GateReason) => void;
  toast: (message: string) => void;
  t: (key: StringKey, vars?: Record<string, string | number>) => string;
}

let ctx: EngineContext | null = null;
const mediaPass = new MediaPassManager();
export const configure = (next: EngineContext): void => {
  if (ctx?.signedIn && !next.signedIn) mediaPass.clear();
  ctx = next;
};

const store = usePlayerStore;
const get = store.getState;
const set = store.setState;

let ready: Promise<void> | null = null;
let grant: (PlayGrant & { trackId: string }) | null = null;
let preloaded: { trackId: string; grant: PlayGrant | null } | null = null;
let preloading: string | null = null;
let loadToken = 0;
let retried = false;
let legacyRetried = false;
let countedTrackId: string | null = null;
let nativeLoaded = false;
let resumeAtMs = 0;
let logOpen = false;
let promptPlayed = false;
let bufferTimer: ReturnType<typeof setTimeout> | null = null;
let sleepTimer: ReturnType<typeof setTimeout> | null = null;
let lastPersist = 0;
let promptPlayer: ReturnType<typeof createAudioPlayer> | null = null;

const HISTORY_KEY = 'geet-history-queue';
const QUEUE_KEY = 'geet-player-queue';

// ---------------------------------------------------------------- setup

export function setup(): Promise<void> {
  ready ??= (async () => {
    // Android 13+: the media notification needs this permission to show (asked once, never blocks playback).
    if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
      void PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS' as never).catch(
        () => undefined,
      );
    }
    try {
      await TrackPlayer.setupPlayer({ autoHandleInterruptions: true });
    } catch {
      /* already initialised (fast refresh or service restart) */
    }
    await TrackPlayer.updateOptions({
      android: {
        appKilledPlaybackBehavior: AppKilledPlaybackBehavior.StopPlaybackAndRemoveNotification,
      },
      capabilities: [
        Capability.Play,
        Capability.Pause,
        Capability.SkipToNext,
        Capability.SkipToPrevious,
        Capability.SeekTo,
      ],
      notificationCapabilities: [
        Capability.Play,
        Capability.Pause,
        Capability.SkipToNext,
        Capability.SkipToPrevious,
        Capability.SeekTo,
      ],
      progressUpdateEventInterval: 0.5,
    });
  })();
  return ready;
}

let listening: (() => void) | null = null;

/** Registers the native event listeners once. Returns an unsubscribe function. */
export function init(): () => void {
  if (listening) return listening;
  void setup();
  const subs = [
    TrackPlayer.addEventListener(Event.PlaybackState, ({ state }) => onState(state)),
    TrackPlayer.addEventListener(Event.PlaybackProgressUpdated, ({ position, duration }) =>
      onProgress(position * 1000, duration * 1000),
    ),
    TrackPlayer.addEventListener(Event.PlaybackActiveTrackChanged, (e) =>
      onActiveChanged(e.track?.id as string | undefined, e.lastTrack?.id as string | undefined),
    ),
    TrackPlayer.addEventListener(Event.PlaybackQueueEnded, () => void onEnded()),
    TrackPlayer.addEventListener(Event.PlaybackError, () => void onError()),
  ];
  void restore();
  listening = () => {
    subs.forEach((s) => s.remove());
    listening = null;
  };
  return listening;
}

// ---------------------------------------------------------------- helpers

const toNative = (track: Track, url: string, preview: boolean): AddTrack => ({
  id: track.id,
  url,
  title: track.title,
  artist: track.artist,
  artwork: assetUrl(localItem(track.id)?.coverUri ?? track.coverUrl) ?? undefined,
  duration: preview
    ? PREVIEW_LIMIT_MS / 1000
    : track.durationMs
      ? track.durationMs / 1000
      : undefined,
});

const isPreviewGrant = (g: PlayGrant): boolean => g.preview || !!g.egressLimited;

async function fetchGrant(trackId: string, legacy = false): Promise<PlayGrant> {
  if (!ctx) throw new Error('player not configured');
  if (legacy) {
    const grant = await ctx.api<PlayGrant>(`/api/tracks/${trackId}/play`);
    if (!isPlayableMediaUrl(grant.url)) throw new Error('The media URL is unavailable.');
    return { ...grant, legacy: true };
  }
  if (!ctx.signedIn) {
    return {
      url: mediaUrl(trackMediaKey(trackId, 'preview')),
      expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
      preview: true,
    };
  }
  const pass = await mediaPass.get(() =>
    ctx!.api<{ token: string | null; expiresAt?: number; egressLimited?: boolean }>(
      '/api/media-token',
    ),
  );
  const grant: PlayGrant = pass
    ? {
        url: fullTrackUrl(trackId, pass.token),
        expiresAt: new Date(pass.expiresAt * 1000).toISOString(),
        preview: false,
      }
    : {
        url: mediaUrl(trackMediaKey(trackId, 'preview')),
        expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
        preview: true,
      };
  if (!isPlayableMediaUrl(grant.url)) throw new Error('The media URL is unavailable.');
  return grant;
}

function setQueue(queue: Q.QueueState): void {
  set({ queue });
  void invalidatePreloadIfStale();
  persist(true);
}

async function invalidatePreloadIfStale(): Promise<void> {
  if (!preloaded) return;
  if (Q.peekNext(get().queue)?.track.id === preloaded.trackId && get().queue.repeat !== 'one')
    return;
  preloaded = null;
  try {
    const q = await TrackPlayer.getQueue();
    if (q.length > 1)
      await TrackPlayer.remove(Array.from({ length: q.length - 1 }, (_, i) => i + 1));
  } catch {
    /* nothing queued natively */
  }
}

function persist(force = false): void {
  const now = Date.now();
  if (!force && now - lastPersist < 5000) return;
  lastPersist = now;
  const { queue, positionMs, source } = get();
  if (!queue.current) return;
  void kv.set(QUEUE_KEY, JSON.stringify(Q.toPersisted(queue, positionMs, source)));
}

/** Restores the queue, source and position from the last session. Never starts playing by itself. */
async function restore(): Promise<void> {
  const raw = await kv.get(QUEUE_KEY);
  if (!raw || get().queue.current) return;
  try {
    const p = JSON.parse(raw) as Q.PersistedQueue;
    if (!p?.q?.current) return;
    resumeAtMs = Math.max(0, p.positionMs || 0);
    nativeLoaded = false;
    set({
      queue: Q.fromPersisted(p),
      source: p.source,
      positionMs: resumeAtMs,
      durationMs: p.q.current.durationMs ?? 0,
      playing: false,
    });
  } catch {
    /* corrupt, ignore */
  }
}

// ---------------------------------------------------------------- history

async function sendHistory(entry: HistoryEntry): Promise<void> {
  if (!ctx) return;
  try {
    await ctx.api('/api/history', { method: 'POST', body: entry });
  } catch (err) {
    if (isNetworkError(err)) await queueHistory(entry);
    // Other failures: play logging is best effort and must never interrupt playback.
  }
}

async function queueHistory(entry: HistoryEntry): Promise<void> {
  const list = await readHistory();
  await kv.set(HISTORY_KEY, JSON.stringify(enqueueHistory(list, entry)));
}

async function readHistory(): Promise<HistoryEntry[]> {
  try {
    const parsed: unknown = JSON.parse((await kv.get(HISTORY_KEY)) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isHistoryEntry) : [];
  } catch {
    return [];
  }
}

/** Sends queued offline plays, oldest first, stopping at the first failure. */
export async function flushHistory(): Promise<void> {
  if (!ctx?.signedIn) return;
  let list = await readHistory();
  while (list.length) {
    try {
      await ctx.api('/api/history', { method: 'POST', body: list[0] });
      list = list.slice(1);
      await kv.set(HISTORY_KEY, JSON.stringify(list));
    } catch {
      return;
    }
  }
}

function logPlay(outcome: Outcome, listenedMsOverride?: number): void {
  const track = get().queue.current;
  if (!logOpen || !track) return;
  logOpen = false;
  const entry = decideLog({
    signedIn: !!ctx?.signedIn,
    trackId: track.id,
    listenedMs: listenedMsOverride ?? get().positionMs,
    outcome,
  });
  if (entry) void sendHistory(entry);
}

// ---------------------------------------------------------------- native events

function onState(state: State): void {
  if (state === State.Buffering || state === State.Loading) {
    bufferTimer ??= setTimeout(() => set({ buffering: true }), 800);
    return;
  }
  if (bufferTimer) {
    clearTimeout(bufferTimer);
    bufferTimer = null;
  }
  set({ buffering: false });
  if (state === State.Playing) {
    set({ playing: true, loading: false });
    logOpen = true;
    const track = get().queue.current;
    if (
      track &&
      grant?.trackId === track.id &&
      !grant.legacy &&
      countedTrackId !== track.id &&
      ctx
    ) {
      countedTrackId = track.id;
      void ctx.api(`/api/tracks/${track.id}/play`, { method: 'POST' }).catch(() => undefined);
    }
  } else if (state === State.Paused || state === State.Stopped || state === State.Ready) {
    set({ playing: false, loading: state === State.Ready ? false : get().loading });
  }
}

function onProgress(positionMs: number, nativeDurationMs: number): void {
  const s = get();
  const durationMs = nativeDurationMs > 0 ? nativeDurationMs : s.durationMs;
  const phase = previewPhase(s.isPreview, positionMs);
  set({ positionMs, durationMs, previewPhase: phase });
  persist();
  if (phase === 'ended' && !s.previewEnded) {
    void finishPreview();
    return;
  }
  // Preload the next song when 20 s remain (full songs only; previews are 40 s).
  if (
    !jam &&
    !s.isPreview &&
    s.queue.repeat !== 'one' &&
    !(s.sleep.option === 'end') &&
    shouldPreload(positionMs, durationMs)
  ) {
    void preloadNext();
  }
}

function onActiveChanged(id: string | undefined, lastId: string | undefined): void {
  // A gapless transition into the preloaded song: advance the logical queue to match.
  const cur = get().queue.current;
  if (!id || !preloaded || id !== preloaded.trackId || id === cur?.id || lastId !== cur?.id) return;
  logPlay('completed', get().durationMs);
  const next = Q.advance(get().queue);
  if (!next) return;
  grant = preloaded.grant ? { ...preloaded.grant, trackId: id } : null;
  preloaded = null;
  retried = false;
  set({
    queue: next,
    positionMs: 0,
    durationMs: next.current?.durationMs ?? 0,
    isPreview: grant ? isPreviewGrant(grant) : false,
    previewPhase: 'full',
    previewEnded: false,
  });
  void invalidatePreloadIfStale();
  persist(true);
}

async function onEnded(): Promise<void> {
  const s = get();
  if (jam) {
    // In a jam the room decides what plays next, never the local queue.
    logPlay('completed', s.durationMs);
    set({ playing: false });
    jam.ended();
    return;
  }
  if (s.isPreview) {
    void finishPreview();
    return;
  }
  logPlay('completed', s.durationMs);
  if (s.sleep.option === 'end') {
    clearSleep();
    set({ playing: false });
    return;
  }
  const next = Q.advance(s.queue);
  if (next?.current) {
    set({ queue: next });
    await loadTrack(next.current, 0, true);
    return;
  }
  // Extend the context with similar tracks so playback can continue past the original queue.
  const last = s.queue.current;
  if (ctx?.signedIn && ctx.autoplaySimilar && last) {
    try {
      const { items } = await ctx.api<{ items: Track[] }>(
        `/api/tracks/${encodeURIComponent(last.id)}/related`,
      );
      let latest = get().queue;
      if (latest.current?.id !== last.id || Q.peekNext(latest)) return;
      let extended = Q.appendContext(latest, items);
      if (extended === latest) {
        const { songs } = await ctx.api<{ songs: Track[] }>(
          `/api/search?q=${encodeURIComponent(last.artist)}&type=songs`,
        );
        latest = get().queue;
        if (latest.current?.id !== last.id || Q.peekNext(latest)) return;
        extended = Q.appendContext(latest, songs);
      }
      if (extended !== latest) {
        const next = Q.advance(extended);
        if (next?.current) {
          set({ source: 'Autoplay' });
          setQueue(next);
          await loadTrack(next.current, 0, true);
          return;
        }
      }
    } catch {
      // Recommendations are best-effort; normal end-of-queue behavior remains available.
    }
  }
  set({ playing: false, positionMs: 0 });
}

async function onError(): Promise<void> {
  const track = get().queue.current;
  if (!track || !ctx) return;
  if (!retried) {
    // Refresh the pass once before trying the compatibility endpoint.
    retried = true;
    mediaPass.clear();
    await loadTrack(track, get().positionMs, true, { fresh: true });
    return;
  }
  if (!legacyRetried && ctx.signedIn) {
    legacyRetried = true;
    await loadTrack(track, get().positionMs, true, { fresh: true, legacy: true });
    return;
  }
  set({ playing: false, loading: false });
  ctx.toast(ctx.t('player.failed', { title: track.title }));
  const next = Q.advance(get().queue);
  if (next?.current && get().queue.context.length + get().queue.userQueue.length > 1) {
    logOpen = false;
    set({ queue: next });
    retried = false;
    await loadTrack(next.current, 0, true);
  }
}

// ---------------------------------------------------------------- preview

async function finishPreview(): Promise<void> {
  if (get().previewEnded) return;
  set({ previewEnded: true, playing: false, positionMs: PREVIEW_LIMIT_MS, previewPhase: 'ended' });
  try {
    await TrackPlayer.pause();
  } catch {
    /* ignore */
  }
  logPlay('partial', PREVIEW_LIMIT_MS);
  if (!ctx) return;
  if (!ctx.signedIn) {
    ctx.openGate('preview');
    if (!promptPlayed) {
      promptPlayed = true; // once per session (doc 06)
      try {
        promptPlayer ??= createAudioPlayer(require('../../assets/audio/signin-prompt.mp3'));
        void promptPlayer.seekTo(0);
        promptPlayer.play();
      } catch {
        /* the sheet still works without the sound */
      }
    }
  } else {
    ctx.toast(ctx.t('player.previewOnly'));
  }
}

// ---------------------------------------------------------------- loading and preload

async function loadTrack(
  track: Track,
  startMs: number,
  autoplay: boolean,
  opts: { fresh?: boolean; legacy?: boolean } = {},
): Promise<void> {
  if (!ctx) return;
  if (!opts.fresh) {
    retried = false;
    legacyRetried = false;
    countedTrackId = null;
  }
  const token = ++loadToken;
  set({
    loading: true,
    buffering: false,
    positionMs: startMs,
    durationMs: track.durationMs ?? 0,
    previewEnded: false,
    previewPhase: 'full',
  });
  try {
    await setup();
    // A saved song always plays from the device (no data, works offline); `fresh` retries go remote.
    const local = opts.fresh ? undefined : localItem(track.id);
    const g: PlayGrant | null = local
      ? null
      : preloaded?.trackId === track.id && preloaded.grant && !opts.fresh
        ? preloaded.grant
        : await fetchGrant(track.id, opts.legacy);
    if (token !== loadToken) return;
    preloaded = null;
    const preview = g ? isPreviewGrant(g) : false;
    grant = g ? { ...g, trackId: track.id } : null;
    await TrackPlayer.reset();
    await TrackPlayer.add(toNative(track, local ? local.audioUri : g!.url, preview));
    if (startMs > 0) await TrackPlayer.seekTo(startMs / 1000);
    nativeLoaded = true;
    resumeAtMs = 0;
    await TrackPlayer.setRepeatMode(
      get().queue.repeat === 'one' ? NativeRepeat.Track : NativeRepeat.Off,
    );
    set({
      isPreview: preview,
      previewPhase: previewPhase(preview, startMs),
      durationMs: preview ? PREVIEW_LIMIT_MS : (track.durationMs ?? 0),
    });
    if (!opts.fresh) retried = false;
    if (autoplay) await TrackPlayer.play();
    else set({ loading: false });
    persist(true);
  } catch (err) {
    if (token !== loadToken) return;
    set({ loading: false, playing: false });
    if (!retried && !(err instanceof ApiError && err.status === 404)) {
      retried = true;
      await loadTrack(track, startMs, autoplay, { fresh: true });
      return;
    }
    ctx.toast(
      err instanceof ApiError && err.code === 'network'
        ? ctx.t('err.help')
        : ctx.t('player.failed', { title: track.title }),
    );
    retried = false;
  }
}

async function preloadNext(): Promise<void> {
  const q = get().queue;
  const peek = Q.peekNext(q);
  if (
    !peek ||
    preloading === peek.track.id ||
    preloaded?.trackId === peek.track.id ||
    peek.track.id === q.current?.id
  )
    return;
  preloading = peek.track.id;
  try {
    const local = localItem(peek.track.id);
    const g = local ? null : await fetchGrant(peek.track.id);
    // Still the right next song, and the user has not moved on?
    if (Q.peekNext(get().queue)?.track.id !== peek.track.id || (g && isPreviewGrant(g))) return;
    preloaded = { trackId: peek.track.id, grant: g };
    await TrackPlayer.add(toNative(peek.track, local ? local.audioUri : g!.url, false));
  } catch {
    preloaded = null; // playback falls back to a normal load at the end of the song
  } finally {
    preloading = null;
  }
}

async function refreshIfNeeded(): Promise<void> {
  const track = get().queue.current;
  if (!track || !grant || grant.trackId !== track.id) return;
  if (new Date(grant.expiresAt).getTime() <= Date.now()) {
    mediaPass.clear();
    await loadTrack(track, get().positionMs, get().playing, { fresh: true });
    return;
  }
  if (ctx?.signedIn)
    void mediaPass.get(() =>
      ctx!.api<{ token: string | null; expiresAt?: number; egressLimited?: boolean }>(
        '/api/media-token',
      ),
    );
}

// ---------------------------------------------------------------- public controls

export async function playTrack(
  track: Track,
  list: Track[] = [track],
  source = 'Home',
): Promise<void> {
  if (get().queue.current && get().queue.current?.id !== track.id)
    logPlay(get().playing || get().positionMs > 0 ? 'skipped' : 'partial');
  retried = false;
  legacyRetried = false;
  countedTrackId = null;
  set({ source });
  setQueue(Q.startQueue(get().queue, track, list));
  await loadTrack(track, 0, true);
}

export async function resumeLocal(): Promise<void> {
  const s = get();
  const track = s.queue.current;
  if (!track) return;
  if (s.previewEnded || !nativeLoaded) {
    // Restart a finished preview, or load a restored queue (position is kept for restores).
    await loadTrack(track, s.previewEnded ? 0 : resumeAtMs, true);
    return;
  }
  await refreshIfNeeded();
  await TrackPlayer.play();
}

export async function pauseLocal(): Promise<void> {
  await TrackPlayer.pause();
  logPlay('partial');
  persist(true);
}

export async function toggleLocal(): Promise<void> {
  if (get().playing) await pauseLocal();
  else await resumeLocal();
}

export async function nextLocal(): Promise<void> {
  const q = get().queue;
  const adv = Q.advance(q);
  if (!adv?.current) return;
  logPlay('skipped');
  set({ queue: adv });
  retried = false;
  await loadTrack(adv.current, 0, true);
  void invalidatePreloadIfStale();
  persist(true);
}

export async function previousLocal(): Promise<void> {
  const s = get();
  if (s.positionMs > 3000 || !Q.retreat(s.queue)) {
    await seekLocal(0);
    return;
  }
  const back = Q.retreat(s.queue)!;
  logPlay('skipped');
  set({ queue: back });
  retried = false;
  await loadTrack(back.current!, 0, true);
}

export async function seekLocal(ms: number): Promise<void> {
  const s = get();
  const target = clampSeek(ms, s.isPreview, s.durationMs);
  if (!nativeLoaded) {
    resumeAtMs = target;
    set({ positionMs: target });
    return;
  }
  if (grant && s.queue.current) {
    if (new Date(grant.expiresAt).getTime() <= Date.now()) {
      mediaPass.clear();
      await loadTrack(s.queue.current, target, s.playing, { fresh: true });
      return;
    }
    if (ctx?.signedIn)
      void mediaPass.get(() =>
        ctx!.api<{ token: string | null; expiresAt?: number; egressLimited?: boolean }>(
          '/api/media-token',
        ),
      );
  }
  set({ positionMs: target });
  await TrackPlayer.seekTo(target / 1000);
}

export function setShuffle(on: boolean): void {
  setQueue(Q.setShuffle(get().queue, on));
}

export async function cycleRepeat(): Promise<void> {
  const repeat = Q.cycleRepeat(get().queue.repeat);
  setQueue({ ...get().queue, repeat });
  if (nativeLoaded)
    await TrackPlayer.setRepeatMode(repeat === 'one' ? NativeRepeat.Track : NativeRepeat.Off);
}

export const addToQueue = (track: Track): void => setQueue(Q.addToQueue(get().queue, track));
export const playNextInQueue = (track: Track): void => setQueue(Q.playNext(get().queue, track));
export const removeFromQueue = (key: string): void => setQueue(Q.removeFromQueue(get().queue, key));
export const reorderQueue = (from: number, to: number): void =>
  setQueue(Q.reorderQueue(get().queue, from, to));
export const clearUserQueue = (): void => setQueue(Q.clearQueue(get().queue));

export async function jumpToContext(contextIndex: number): Promise<void> {
  const q = Q.jumpToContext(get().queue, contextIndex);
  if (!q?.current) return;
  logPlay('skipped');
  set({ queue: q });
  await loadTrack(q.current, 0, true);
}

// ---------------------------------------------------------------- sleep timer

function clearSleep(): void {
  if (sleepTimer) clearTimeout(sleepTimer);
  sleepTimer = null;
  set({ sleep: { option: 'off', endsAt: null } });
}

export function setSleep(option: SleepOption): void {
  if (sleepTimer) clearTimeout(sleepTimer);
  sleepTimer = null;
  const endsAt = sleepDeadline(option, Date.now());
  set({ sleep: { option, endsAt } });
  if (endsAt) {
    sleepTimer = setTimeout(() => {
      void pauseLocal();
      clearSleep();
    }, endsAt - Date.now());
  }
  // "End of this song" must not roll into a preloaded next song.
  if (option === 'end') void invalidatePreloadIfStale();
}

// ---------------------------------------------------------------- lifecycle

/** Sign-out: stop audio, clear queue and logging state. */
export async function reset(): Promise<void> {
  loadToken++;
  logOpen = false;
  mediaPass.clear();
  retried = false;
  legacyRetried = false;
  countedTrackId = null;
  grant = null;
  preloaded = null;
  nativeLoaded = false;
  clearSleep();
  try {
    await TrackPlayer.reset();
  } catch {
    /* not set up */
  }
  set({
    queue: Q.emptyQueue(),
    playing: false,
    positionMs: 0,
    durationMs: 0,
    isPreview: false,
    previewPhase: 'full',
    previewEnded: false,
    loading: false,
    buffering: false,
  });
  await kv.remove(QUEUE_KEY);
  await kv.remove(HISTORY_KEY);
}

/** Remote ducking: pause for a call or another app, resume when the interruption ends. */
export async function onDuck(paused: boolean, permanent: boolean): Promise<void> {
  if (permanent || paused) await pauseLocal();
  else if (get().queue.current) await resumeLocal();
}

// ---------------------------------------------------------------- jam mode
/**
 * While a jam is active the room, not the person, drives playback. The jam controller registers
 * these hooks; every transport press (mini player, full player, notification, headphones) is
 * routed to `control`, which either posts a new room state or tells a member they cannot.
 * The `*Local` functions above act on this device only and are what the controller calls.
 */
export type { JamIntent };
export interface JamHooks {
  control: (intent: JamIntent, ms?: number) => void;
  /** The room's song finished on this device. */
  ended: () => void;
}
let jam: JamHooks | null = null;

export function setJamHooks(hooks: JamHooks | null): void {
  jam = hooks;
}
export const isJamActive = (): boolean => jam !== null;

export const resume = (): Promise<void> =>
  jam ? (jam.control('play'), Promise.resolve()) : resumeLocal();
export const pause = (): Promise<void> =>
  jam ? (jam.control('pause'), Promise.resolve()) : pauseLocal();
export const toggle = (): Promise<void> =>
  jam ? (jam.control('toggle'), Promise.resolve()) : toggleLocal();
export const next = (): Promise<void> =>
  jam ? (jam.control('next'), Promise.resolve()) : nextLocal();
export const previous = (): Promise<void> =>
  jam ? (jam.control('previous'), Promise.resolve()) : previousLocal();
export const seek = (ms: number): Promise<void> =>
  jam ? (jam.control('seek', ms), Promise.resolve()) : seekLocal(ms);

/** Loads the room's song at `startMs` as a one-song queue. Never previews: jams are signed-in only. */
export async function playJamTrack(
  track: Track,
  startMs: number,
  autoplay: boolean,
): Promise<void> {
  const cur = get().queue.current;
  if (cur && cur.id !== track.id) logPlay('skipped');
  retried = false;
  set({ source: 'Jam' });
  setQueue(Q.startQueue(get().queue, track, [track]));
  await loadTrack(track, Math.max(0, startMs), autoplay);
  await TrackPlayer.setRate(1);
}

export async function setPlaybackRate(rate: number): Promise<void> {
  await TrackPlayer.setRate(rate);
}

export const isPlayingLocally = (): boolean => get().playing;
export const localPositionMs = (): number => get().positionMs;
