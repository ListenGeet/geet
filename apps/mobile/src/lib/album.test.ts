import { describe, expect, it } from 'vitest';
import { albumSlug } from './album';
import { routeForWebPath, shareUrl } from './links';
import { isShareable } from './playlist';

describe('albums', () => {
  it('builds the same slug as the API', () => {
    expect(albumSlug('  Moon Child ', 'Sidhu Moose Wala')).toBe('moon child--sidhu moose wala');
    expect(albumSlug('ＡＢＣ', 'X')).toBe('abc--x');
  });
  it('maps album deep links and share URLs', () => {
    expect(routeForWebPath('https://listengeet.com/album/moon%20child--sidhu')).toBe(
      '/album/moon%20child--sidhu',
    );
    expect(shareUrl.album('a--b')).toBe('https://listengeet.com/album/a--b');
  });
});

describe('playlist sharing', () => {
  it('only unlisted and public playlists have a working link', () => {
    expect(isShareable('private')).toBe(false);
    expect(isShareable(undefined)).toBe(false);
    expect(isShareable('unlisted')).toBe(true);
    expect(isShareable('public')).toBe(true);
  });
});
