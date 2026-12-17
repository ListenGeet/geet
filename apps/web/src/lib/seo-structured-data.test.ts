import { describe, expect, it } from 'vitest';
import { catalogueStructuredData, trackArtistsStructuredData } from './seo-structured-data';

describe('catalogue structured data', () => {
  it('describes a collection page with canonical typed entities', () => {
    expect(
      catalogueStructuredData('/new', 'New songs', 'Recently added songs.', [
        { type: 'MusicRecording', name: 'Test Song', url: '/song/test-song-abc123def456' },
      ]),
    ).toEqual({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': 'https://listengeet.com/new',
      name: 'New songs',
      description: 'Recently added songs.',
      url: 'https://listengeet.com/new',
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: 1,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            item: {
              '@type': 'MusicRecording',
              '@id': 'https://listengeet.com/song/test-song-abc123def456',
              name: 'Test Song',
              url: 'https://listengeet.com/song/test-song-abc123def456',
            },
          },
        ],
      },
    });
  });
});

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
