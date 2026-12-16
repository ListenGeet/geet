/** Signed audio URLs last 2 h; refresh when within 5 min of expiry (doc 06). */
export const REFRESH_WINDOW_MS = 5 * 60_000;

export interface PlayGrant {
  url: string;
  expiresAt: string;
  preview: boolean;
  egressLimited?: boolean;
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

export interface MediaPass {
  token: string;
  expiresAt: number;
  egressLimited: boolean;
}

let pass: MediaPass | null = null;
let pending: Promise<MediaPass | null> | null = null;

export function clearMediaPass() {
  pass = null;
  pending = null;
}

export function hasValidMediaPass(now = Date.now()): boolean {
  return Boolean(pass && pass.expiresAt * 1000 - now > 10 * 60_000 && !pass.egressLimited);
}

export function getMediaPass(
  fetchPass: () => Promise<{ token: string | null; expiresAt?: number; egressLimited?: boolean }>,
): Promise<MediaPass | null> {
  if (pass && hasValidMediaPass()) return Promise.resolve(pass);
  if (pending) return pending;
  pending = (async () => {
    try {
      const result = await fetchPass();
      pass = result.token
        ? {
            token: result.token,
            expiresAt: result.expiresAt ?? Math.floor(Date.now() / 1000) + 1800,
            egressLimited: Boolean(result.egressLimited),
          }
        : { token: '', expiresAt: 0, egressLimited: true };
      return pass;
    } catch {
      return null;
    } finally {
      pending = null;
    }
  })();
  return pending;
}
