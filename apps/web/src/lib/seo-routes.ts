import { slugWithId } from '@geet/shared';
import type { ArtistRef } from '@geet/shared';
import type { Track } from '@/components/player/types';

export function songPath(track: Pick<Track, 'id' | 'publicId' | 'title'>): string {
  return track.publicId
    ? `/song/${slugWithId(track.title, track.publicId)}`
    : `/t/${encodeURIComponent(track.id)}`;
}

export function artistPath(artist: ArtistRef): string {
  return `/artist/${slugWithId(artist.name, artist.id)}`;
}

export function albumPath(title: string, id: string): string {
  return `/album/${slugWithId(title, id)}`;
}
