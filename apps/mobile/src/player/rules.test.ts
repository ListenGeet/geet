import { describe, expect, it } from 'vitest';
import { clampSeek, previewPhase } from './preview';
import { decideLog, enqueueHistory, isHistoryEntry } from './history';
import { isPlayableMediaUrl, needsRefresh, shouldPreload } from './grant';
import { formatRemaining, sleepDeadline } from './sleepTimer';
import { currentLyricIndex, lyricsFooter } from './lyrics';
import { barHeights, BAR_COUNT } from './waveform';

describe('play media URLs', () => {
  it('accepts absolute HTTPS URLs returned by the API', () => {
    expect(isPlayableMediaUrl('https://media.listengeet.com/tracks/id/full.m4a')).toBe(true);
  });
  it('rejects relative, HTTP and non-string media values', () => {
    expect(isPlayableMediaUrl('/tracks/id/full.m4a')).toBe(false);
    expect(isPlayableMediaUrl('http://media.listengeet.com/tracks/id/full.m4a')).toBe(false);
    expect(isPlayableMediaUrl(null)).toBe(false);
  });
});

describe('preview limits', () => {
  it('warns at 35 s and ends at 40 s', () => {
    expect(previewPhase(true, 0)).toBe('playing');
    expect(previewPhase(true, 34_999)).toBe('playing');
    expect(previewPhase(true, 35_000)).toBe('ending');
    expect(previewPhase(true, 40_000)).toBe('ended');
    expect(previewPhase(false, 500_000)).toBe('full');
  });
  it('never lets a preview seek past 40 s', () => {
    expect(clampSeek(120_000, true, 231_000)).toBe(40_000);
    expect(clampSeek(120_000, true, 30_000)).toBe(30_000);
    expect(clampSeek(120_000, false, 231_000)).toBe(120_000);
    expect(clampSeek(-5, false, 231_000)).toBe(0);
  });
});

describe('history', () => {
  it('logs nothing for guests or short partials', () => {
    expect(
      decideLog({ signedIn: false, trackId: 'x', listenedMs: 90_000, outcome: 'completed' }),
    ).toBeNull();
    expect(
      decideLog({ signedIn: true, trackId: 'x', listenedMs: 29_999, outcome: 'partial' }),
    ).toBeNull();
    expect(
      decideLog({ signedIn: true, trackId: null, listenedMs: 99_999, outcome: 'completed' }),
    ).toBeNull();
  });
  it('keeps short skips and completions, rounds ms', () => {
    expect(
      decideLog({ signedIn: true, trackId: 'x', listenedMs: 4_200.6, outcome: 'skipped' }),
    ).toEqual({ trackId: 'x', listenedMs: 4201, outcome: 'skipped' });
    expect(
      decideLog({ signedIn: true, trackId: 'x', listenedMs: 31_000, outcome: 'partial' })?.outcome,
    ).toBe('partial');
  });
  it('caps the offline queue at 100 and validates entries', () => {
    let q: ReturnType<typeof enqueueHistory> = [];
    for (let i = 0; i < 120; i++)
      q = enqueueHistory(q, { trackId: String(i), listenedMs: 1, outcome: 'skipped' });
    expect(q).toHaveLength(100);
    expect(q[0]!.trackId).toBe('20');
    expect(isHistoryEntry({ trackId: 'a', listenedMs: 5, outcome: 'completed' })).toBe(true);
    expect(isHistoryEntry({ trackId: 'a', listenedMs: 5.5, outcome: 'completed' })).toBe(false);
    expect(isHistoryEntry(null)).toBe(false);
  });
});

describe('url refresh and preload', () => {
  it('refreshes within 5 minutes of expiry', () => {
    const now = Date.parse('2026-12-10T10:00:00Z');
    expect(needsRefresh('2026-12-10T12:00:00Z', now)).toBe(false);
    expect(needsRefresh('2026-12-10T10:04:59Z', now)).toBe(true);
    expect(needsRefresh('garbage', now)).toBe(true);
  });
  it('preloads at 20 s remaining', () => {
    expect(shouldPreload(100_000, 200_000)).toBe(false);
    expect(shouldPreload(180_000, 200_000)).toBe(true);
    expect(shouldPreload(1, 0)).toBe(false);
  });
});

describe('sleep timer', () => {
  it('computes deadlines and labels', () => {
    expect(sleepDeadline(30, 1000)).toBe(1000 + 30 * 60_000);
    expect(sleepDeadline('off', 1000)).toBeNull();
    expect(sleepDeadline('end', 1000)).toBeNull();
    expect(formatRemaining(29 * 60_000 + 1)).toBe('30 min');
    expect(formatRemaining(10)).toBe('1 min');
  });
});

describe('lyrics', () => {
  const lines = [
    { t_ms: 1000, line: 'a' },
    { t_ms: 5000, line: 'b' },
    { t_ms: 9000, line: 'c' },
  ];
  it('finds the current line', () => {
    expect(currentLyricIndex(lines, 0)).toBe(-1);
    expect(currentLyricIndex(lines, 1000)).toBe(0);
    expect(currentLyricIndex(lines, 8999)).toBe(1);
    expect(currentLyricIndex(lines, 99999)).toBe(2);
    expect(currentLyricIndex([], 5)).toBe(-1);
  });
  it('uses the doc 06 footers', () => {
    expect(lyricsFooter('lrclib')).toBe('Lyrics from LRCLIB via LyricsLIB.');
    expect(lyricsFooter(undefined)).toBeNull();
  });
});

describe('waveform bars', () => {
  it('resamples real peaks to 64 bars in 0.2..1', () => {
    const { bars, synthetic } = barHeights(
      Array.from({ length: 500 }, (_, i) => (i % 50) / 50),
      'id',
    );
    expect(synthetic).toBe(false);
    expect(bars).toHaveLength(BAR_COUNT);
    expect(Math.min(...bars)).toBeGreaterThanOrEqual(0.2);
    expect(Math.max(...bars)).toBeLessThanOrEqual(1);
  });
  it('falls back to stable, flat-ish hash bars', () => {
    const a = barHeights(null, 'track-1');
    expect(a.synthetic).toBe(true);
    expect(a.bars).toEqual(barHeights([], 'track-1').bars);
    expect(Math.max(...a.bars)).toBeLessThan(0.7);
  });
});
