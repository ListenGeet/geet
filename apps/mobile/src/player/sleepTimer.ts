export type SleepOption = 'off' | 15 | 30 | 45 | 60 | 'end';
export const SLEEP_OPTIONS: SleepOption[] = ['off', 15, 30, 45, 60, 'end'];

/** Deadline in ms since epoch for a timed option; null for Off and End of this song. */
export function sleepDeadline(option: SleepOption, now: number): number | null {
  return typeof option === 'number' ? now + option * 60_000 : null;
}

/** "12 min" style label for the moon indicator; rounds up so it never shows 0 while active. */
export function formatRemaining(ms: number): string {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  return `${minutes} min`;
}
