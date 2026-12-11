import { hashString } from '@/lib/cover';

export const BAR_COUNT = 64;

/**
 * 64 bar heights in 0.2..1 (doc 06). Real peaks are resampled by max-pooling and normalised.
 * With no stored waveform the heights come from a hash of the track id: flat-ish on purpose,
 * so it never looks like real audio.
 */
export function barHeights(
  waveform: number[] | null | undefined,
  trackId: string,
): { bars: number[]; synthetic: boolean } {
  if (waveform && waveform.length > 0) {
    const max = Math.max(...waveform, 1e-9);
    const bars = Array.from({ length: BAR_COUNT }, (_, i) => {
      const from = Math.floor((i * waveform.length) / BAR_COUNT);
      const to = Math.max(from + 1, Math.floor(((i + 1) * waveform.length) / BAR_COUNT));
      let peak = 0;
      for (let k = from; k < to && k < waveform.length; k++)
        peak = Math.max(peak, Math.abs(waveform[k]!));
      return 0.2 + 0.8 * Math.min(1, peak / max);
    });
    return { bars, synthetic: false };
  }
  let seed = hashString(trackId) || 1;
  const bars = Array.from({ length: BAR_COUNT }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return 0.35 + 0.25 * (seed / 0xffffffff);
  });
  return { bars, synthetic: true };
}
