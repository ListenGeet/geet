import { describe, expect, it } from 'vitest';
import { canShowLyrics } from './lyrics';

describe('lyrics visibility', () => {
  it('shows lyrics only when the track flag allows it and the setting is enabled', () => {
    expect(canShowLyrics({ trackHasLyrics: false })).toBe(false);
    expect(canShowLyrics({ trackHasLyrics: true })).toBe(true);
    expect(canShowLyrics({ trackHasLyrics: true, showLyrics: false })).toBe(false);
  });

  it('hides expected lyrics after a successful fetch returns none', () => {
    expect(
      canShowLyrics({
        trackHasLyrics: true,
        lyricsLoaded: true,
        fetchedLyricsAvailable: false,
      }),
    ).toBe(false);
  });

  it('keeps cached offline lyrics available without the server flag', () => {
    expect(canShowLyrics({ trackHasLyrics: false, offlineLyricsAvailable: true })).toBe(true);
  });
});
