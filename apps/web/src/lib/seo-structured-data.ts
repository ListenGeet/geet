import type { ArtistRef } from '@geet/shared';
import type { Track } from '@/components/player/types';
import { artistPath } from './seo-routes';

const SITE_URL = 'https://listengeet.com';

export type CatalogueStructuredItem = {
  type: 'MusicRecording' | 'MusicGroup' | 'MusicAlbum';
  name: string;
  url: string;
};

export function catalogueStructuredData(
  path: string,
  name: string,
  description: string,
  items: CatalogueStructuredItem[],
) {
  const url = `${SITE_URL}${path}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': url,
    name,
    description,
    url,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: items.length,
      itemListElement: items.map((item, index) => {
        const itemUrl = `${SITE_URL}${item.url}`;
        return {
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': item.type,
            '@id': itemUrl,
            name: item.name,
            url: itemUrl,
          },
        };
      }),
    },
  };
}

export function artistStructuredData(artist: ArtistRef) {
  const url = `${SITE_URL}${artistPath(artist)}`;
  return {
    '@type': 'MusicGroup',
    '@id': url,
    name: artist.name,
    url,
  };
}

export function trackArtistsStructuredData(track: Pick<Track, 'artist' | 'artists'>) {
  return track.artists?.length
    ? track.artists.map(artistStructuredData)
    : { '@type': 'MusicGroup', name: track.artist };
}
