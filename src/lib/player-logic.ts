export type RepeatMode = 'off' | 'all' | 'one';

export function pickNextIndex(
  queueLength: number,
  index: number,
  options: {
    shuffle: boolean;
    repeat: RepeatMode;
    played?: ReadonlySet<number>;
    random?: () => number;
  },
): number {
  if (queueLength === 0) return -1;
  if (options.shuffle) {
    const played = options.played ?? new Set<number>();
    const choices = Array.from({ length: queueLength }, (_, item) => item).filter(
      (item) => item !== index && !played.has(item),
    );
    if (choices.length) return choices[Math.floor((options.random ?? Math.random)() * choices.length)];
    return options.repeat === 'all' ? 0 : -1;
  }
  if (index + 1 < queueLength) return index + 1;
  return options.repeat === 'all' ? 0 : -1;
}

export function pickPreviousIndex(history: readonly number[], currentIndex: number): number {
  return history.length ? history[history.length - 1] : currentIndex;
}

export function shouldCutGuestPreview({
  signedIn,
  savedOffline,
  position,
  limit = 39.6,
}: {
  signedIn: boolean;
  savedOffline: boolean;
  position: number;
  limit?: number;
}): boolean {
  return !signedIn && !savedOffline && position >= limit;
}

export function shouldCountWarmStream({ signedIn, cached }: { signedIn: boolean; cached: boolean }): boolean {
  return signedIn && cached;
}

export function restoredPosition(position: number | null | undefined): number {
  return position && position > 0 ? position : 0;
}

export function canAutoQueue({
  signedIn,
  autoplay,
  hasEndedHandler,
  online,
  extending,
}: {
  signedIn: boolean;
  autoplay: boolean;
  hasEndedHandler: boolean;
  online: boolean;
  extending: boolean;
}): boolean {
  return signedIn && autoplay && !hasEndedHandler && online && !extending;
}
