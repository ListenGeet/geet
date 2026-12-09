import { describe, expect, it } from 'vitest';
import { routeForWebPath, shareUrl } from './links';

describe('routeForWebPath', () => {
  it('maps the five deep-link shapes', () => {
    expect(routeForWebPath('https://listengeet.com/t/abc')).toBe('/track/abc');
    expect(routeForWebPath('https://listengeet.com/j/K7M2QX')).toBe('/jam/join/K7M2QX');
    expect(routeForWebPath('https://listengeet.com/u/hardeep')).toBe('/user/hardeep');
    expect(routeForWebPath('/playlist/p1')).toBe('/playlist/p1');
    expect(routeForWebPath('https://listengeet.com/artist/diljit%20dosanjh')).toBe(
      '/artist/diljit%20dosanjh',
    );
  });
  it('accepts the geet:// scheme and search params', () => {
    expect(routeForWebPath('geet://t/abc')).toBe('/track/abc');
    expect(routeForWebPath('/search?genre=Pop')).toBe('/search?genre=Pop');
  });
  it('rejects other hosts and unknown paths', () => {
    expect(routeForWebPath('https://evil.example/t/abc')).toBeNull();
    expect(routeForWebPath('/admin')).toBeNull();
    expect(routeForWebPath('/t')).toBeNull();
  });
  it('builds the same share URLs as the web app', () => {
    expect(shareUrl.track('abc')).toBe('https://listengeet.com/t/abc');
    expect(shareUrl.artist('a b')).toBe('https://listengeet.com/artist/a%20b');
  });
});
