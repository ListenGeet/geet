/** Guest preview rules (doc 06). The server serves a 40 s `preview.m4a`; the client enforces it too. */
export const PREVIEW_LIMIT_MS = 40_000;
export const PREVIEW_WARN_MS = 35_000;

export type PreviewPhase = 'full' | 'playing' | 'ending' | 'ended';

/** `isPreview` is true for guests and for signed-in users when the API says `egressLimited`. */
export function previewPhase(isPreview: boolean, positionMs: number): PreviewPhase {
  if (!isPreview) return 'full';
  if (positionMs >= PREVIEW_LIMIT_MS) return 'ended';
  if (positionMs >= PREVIEW_WARN_MS) return 'ending';
  return 'playing';
}

/** Seeking past the end of a preview is not allowed; clamp to the limit (or duration). */
export function clampSeek(positionMs: number, isPreview: boolean, durationMs: number): number {
  const max = isPreview
    ? Math.min(PREVIEW_LIMIT_MS, durationMs || PREVIEW_LIMIT_MS)
    : durationMs || positionMs;
  return Math.max(0, Math.min(positionMs, max));
}
