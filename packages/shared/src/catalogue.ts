export interface ArtistImageCredit {
  author: string;
  license: string;
  url: string;
}

export interface ArtistRef {
  id: string;
  name: string;
}

export type TrackCreditRole =
  'main_artist' | 'featured_artist' | 'composer' | 'lyricist' | 'producer' | 'music_director';

export interface TrackCredit {
  artistId: string;
  name: string;
  roles: TrackCreditRole[];
}
