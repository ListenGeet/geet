import { describe, expect, it } from 'vitest';
import { trackArtistsStructuredData } from './seo-structured-data';

describe('track artist structured data', () => {
  it('links one MusicGroup entity for each credited artist', () => {
    expect(
      trackArtistsStructuredData({
        artist: 'First Artist, Second Artist',
        artists: [
          { id: 'abc123def456', name: 'First Artist' },
          { id: 'def456abc123', name: 'Second Artist' },
        ],
      }),
    ).toEqual([
      {
        '@type': 'MusicGroup',
        '@id': 'https://listengeet.com/artist/first-artist-abc123def456',
        name: 'First Artist',
        url: 'https://listengeet.com/artist/first-artist-abc123def456',
      },
      {
        '@type': 'MusicGroup',
        '@id': 'https://listengeet.com/artist/second-artist-def456abc123',
        name: 'Second Artist',
        url: 'https://listengeet.com/artist/second-artist-def456abc123',
      },
    ]);
  });

  it('keeps an artist name when references are unavailable', () => {
    expect(trackArtistsStructuredData({ artist: 'Unresolved Artist' })).toEqual({
      '@type': 'MusicGroup',
      name: 'Unresolved Artist',
    });
  });
});
