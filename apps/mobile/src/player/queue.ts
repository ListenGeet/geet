import type { Track } from '@/api';

/**
 * Pure queue model (doc 06). Two lists:
 *  - `userQueue`: "Next in queue", filled by Add to queue / Play next, reorderable.
 *  - `context`: the list that started playback ("Next from {source}"); shuffle only reorders
 *    what is left of it, turning shuffle off restores `original`.
 * `current` may come from either; `contextIndex` always points at the last context song played.
 */
export interface QueueItem {
  key: string;
  track: Track;
}

export interface QueueState {
  current: Track | null;
  currentFromUser: boolean;
  context: Track[];
  original: Track[];
  contextIndex: number;
  userQueue: QueueItem[];
  shuffle: boolean;
  repeat: RepeatMode;
}

export type RepeatMode = 'off' | 'all' | 'one';
export type Rng = () => number;

let keySeed = 0;
const newKey = (track: Track): string => `${track.id}:${++keySeed}`;

export const emptyQueue = (): QueueState => ({
  current: null,
  currentFromUser: false,
  context: [],
  original: [],
  contextIndex: 0,
  userQueue: [],
  shuffle: false,
  repeat: 'off',
});

/** Starts playback of `track` inside `list`. Keeps shuffle and repeat, drops the user queue only if asked. */
export function startQueue(
  prev: QueueState,
  track: Track,
  list: Track[],
  opts: { rng?: Rng; keepUserQueue?: boolean } = {},
): QueueState {
  const base = list.some((t) => t.id === track.id) ? list : [track];
  const index = Math.max(
    0,
    base.findIndex((t) => t.id === track.id),
  );
  let context = base;
  let contextIndex = index;
  if (prev.shuffle) {
    context = shuffleRemainder(base, index, opts.rng ?? Math.random);
    contextIndex = index;
  }
  return {
    ...prev,
    current: track,
    currentFromUser: false,
    context,
    original: base,
    contextIndex,
    userQueue: opts.keepUserQueue === false ? [] : prev.userQueue,
  };
}

/** Fisher-Yates over everything after `index`; songs before and the current one keep their place. */
export function shuffleRemainder(list: Track[], index: number, rng: Rng): Track[] {
  const head = list.slice(0, index + 1);
  const rest = list.slice(index + 1);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [rest[i], rest[j]] = [rest[j]!, rest[i]!];
  }
  return [...head, ...rest];
}

export function setShuffle(q: QueueState, on: boolean, rng: Rng = Math.random): QueueState {
  if (q.shuffle === on) return q;
  if (on) {
    return { ...q, shuffle: true, context: shuffleRemainder(q.context, q.contextIndex, rng) };
  }
  const contextCurrent = q.context[q.contextIndex];
  const restoredIndex = contextCurrent
    ? q.original.findIndex((t) => t.id === contextCurrent.id)
    : -1;
  return {
    ...q,
    shuffle: false,
    context: q.original,
    contextIndex: restoredIndex >= 0 ? restoredIndex : 0,
  };
}

export const cycleRepeat = (mode: RepeatMode): RepeatMode =>
  mode === 'off' ? 'all' : mode === 'all' ? 'one' : 'off';

export function addToQueue(q: QueueState, track: Track): QueueState {
  return { ...q, userQueue: [...q.userQueue, { key: newKey(track), track }] };
}

/** Adds recommendations after the current context without disturbing its playback position. */
export function appendContext(q: QueueState, tracks: Track[]): QueueState {
  const known = new Set([
    ...q.context.slice(q.contextIndex).map((track) => track.id),
    ...(q.current ? [q.current.id] : []),
    ...q.userQueue.map((item) => item.track.id),
  ]);
  const additions = tracks.filter((track) => {
    if (known.has(track.id)) return false;
    known.add(track.id);
    return true;
  });
  if (!additions.length) return q;

  const context = [...q.context, ...additions];
  return {
    ...q,
    context: q.shuffle ? shuffleRemainder(context, q.contextIndex, Math.random) : context,
    original: [...q.original, ...additions],
  };
}

/** "Play next" inserts at the top of Next in queue. */
export function playNext(q: QueueState, track: Track): QueueState {
  return { ...q, userQueue: [{ key: newKey(track), track }, ...q.userQueue] };
}

export function removeFromQueue(q: QueueState, key: string): QueueState {
  return { ...q, userQueue: q.userQueue.filter((i) => i.key !== key) };
}

export function reorderQueue(q: QueueState, from: number, to: number): QueueState {
  if (from === to || from < 0 || from >= q.userQueue.length) return q;
  const target = Math.max(0, Math.min(to, q.userQueue.length - 1));
  const items = q.userQueue.slice();
  const [moved] = items.splice(from, 1);
  items.splice(target, 0, moved!);
  return { ...q, userQueue: items };
}

/** Clear queue keeps the current song and the context. */
export const clearQueue = (q: QueueState): QueueState => ({ ...q, userQueue: [] });

/** What plays after the current song, or null at the end (repeat all wraps the context). */
export function peekNext(
  q: QueueState,
): { track: Track; fromUser: boolean; wrapped: boolean } | null {
  const user = q.userQueue[0];
  if (user) return { track: user.track, fromUser: true, wrapped: false };
  const next = q.context[q.contextIndex + 1];
  if (next) return { track: next, fromUser: false, wrapped: false };
  if (q.repeat === 'all' && q.context.length > 0) {
    return { track: q.context[0]!, fromUser: false, wrapped: true };
  }
  return null;
}

export function advance(q: QueueState): QueueState | null {
  const user = q.userQueue[0];
  if (user) {
    return { ...q, current: user.track, currentFromUser: true, userQueue: q.userQueue.slice(1) };
  }
  const next = q.context[q.contextIndex + 1];
  if (next)
    return { ...q, current: next, currentFromUser: false, contextIndex: q.contextIndex + 1 };
  if (q.repeat === 'all' && q.context.length > 0) {
    return { ...q, current: q.context[0]!, currentFromUser: false, contextIndex: 0 };
  }
  return null;
}

/** Previous goes back through the context (the user queue is not replayed backwards). */
export function retreat(q: QueueState): QueueState | null {
  const prev = q.context[q.contextIndex - 1];
  if (prev)
    return { ...q, current: prev, currentFromUser: false, contextIndex: q.contextIndex - 1 };
  return null;
}

/** Jump to a song in "Next from": makes it current and drops what was skipped. */
export function jumpToContext(q: QueueState, contextIndex: number): QueueState | null {
  const track = q.context[contextIndex];
  if (!track) return null;
  return { ...q, current: track, currentFromUser: false, contextIndex };
}

/** "Next from {source}": the rest of the context after the current context position. */
export const remainingContext = (q: QueueState): { track: Track; contextIndex: number }[] =>
  q.context
    .slice(q.contextIndex + 1)
    .map((track, i) => ({ track, contextIndex: q.contextIndex + 1 + i }));

/** Compact form saved to storage: ids only would lose titles offline, so tracks are kept whole. */
export interface PersistedQueue {
  q: Pick<
    QueueState,
    'current' | 'currentFromUser' | 'context' | 'original' | 'contextIndex' | 'shuffle' | 'repeat'
  > & {
    userQueue: Track[];
  };
  positionMs: number;
  source: string;
}

export function toPersisted(q: QueueState, positionMs: number, source: string): PersistedQueue {
  const { userQueue, ...rest } = q;
  return { q: { ...rest, userQueue: userQueue.map((i) => i.track) }, positionMs, source };
}

export function fromPersisted(p: PersistedQueue): QueueState {
  const { userQueue, ...rest } = p.q;
  return { ...rest, userQueue: userQueue.map((track) => ({ key: newKey(track), track })) };
}
