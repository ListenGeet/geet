import type { ArtistRef } from '@geet/shared';
import type { Track } from '@/components/player/types';
import { artistPath } from './seo-routes';

const SITE_URL = 'https://listengeet.com';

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
