import type { MeDto } from '@/shared/profile';
import type { SignInDeviceItem, SuggestionItem, UserSummary } from '@/shared/social';
import type { ArtistImageCredit, ArtistRef, TrackCredit } from '@geet/shared';

export type { MeDto };
export type { SignInDeviceItem, SuggestionItem, UserSummary };

/** Track object (docs/15). `coverUrl` is a public media URL; resolve with assetUrl(). */
export interface Track {
  id: string;
  title: string;
  artist: string;
  artists?: ArtistRef[];
  credits?: TrackCredit[];
  hasLyrics?: boolean;
  album?: string | null;
  language?: string | null;
  genre?: string | null;
  durationMs?: number | null;
  waveform?: number[] | null;
  coverUrl?: string;
  favourite?: boolean;
  downloaded?: boolean;
}

export interface ArtistCard {
  artist: string;
  artistKey: string;
  artistId: string;
  coverUrl?: string;
  imageUrl?: string | null;
  plays?: number;
}

export interface HomeArtistCard extends ArtistCard {
  coverUrl: string;
}

/** GET /api/home (the code wins over doc 04: flat lists, not a `sections` array). */
export interface HomeData {
  newTracks: Track[];
  popular: Track[];
  artists: HomeArtistCard[];
  promos: Promo[];
  personalized: boolean;
  jumpBack: Track[];
  dailyMixes: { id: string; name: string; tracks: Track[] }[];
  artistsYouLike: HomeArtistCard[];
}

export interface Promo {
  id: string;
  kicker: string;
  title: string;
  buttonLabel: string;
  imageUrl: string;
  link: string;
}

export interface SearchData {
  top: Track | null;
  songs: Track[];
  artists: { id: string; name: string; coverUrl: string; plays: number }[];
}

export interface AlbumData {
  title: string;
  artist: string;
  tracks: Track[];
}

export interface ArtistPageData {
  id: string;
  name: string;
  trackCount: number;
  imageUrl: string | null;
  imageCredit: ArtistImageCredit | null;
  tracks: Track[];
}

export interface SearchHistoryItem {
  id: string;
  query: string;
  created_at: string;
}

export interface TopArtist {
  artist: string;
  artistKey: string;
  artistId: string;
  coverUrl: string | null;
  imageUrl?: string | null;
  plays: number;
}

export interface DownloadCheckData {
  removed: string[];
}
