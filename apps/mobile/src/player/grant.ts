/** Legacy playback grants; direct media passes are managed in @geet/shared. */
export const REFRESH_WINDOW_MS = 5 * 60_000;

export interface PlayGrant {
  url: string;
  expiresAt: string;
  preview: boolean;
  egressLimited?: boolean;
  legacy?: boolean;
}

export const isPlayableMediaUrl = (url: unknown): url is string =>
  typeof url === 'string' && /^https:\/\//i.test(url);

export function needsRefresh(expiresAt: string | number | Date, now = Date.now()): boolean {
  const t = new Date(expiresAt).getTime();
  return !Number.isFinite(t) || t - now <= REFRESH_WINDOW_MS;
}

/** Preload the next song when 20 s remain (doc 06). */
export const PRELOAD_AT_REMAINING_MS = 20_000;
export const shouldPreload = (positionMs: number, durationMs: number): boolean =>
  durationMs > 0 && durationMs - positionMs <= PRELOAD_AT_REMAINING_MS;
