import type { ArtistRef, TrackCredit } from '@geet/shared';

export interface Track {
  id: string;
  publicId?: string;
  title: string;
  artist: string;
  artists?: ArtistRef[];
  credits?: TrackCredit[];
  hasLyrics?: boolean;
  album?: string | null;
  albumId?: string;
  language?: string | null;
  genre?: string | null;
  durationMs?: number | null;
  waveform?: number[] | null;
  coverUrl?: string;
  audioUrl?: string;
}

export interface Lyrics {
  plain: string | null;
  synced: { t_ms: number; line: string }[] | null;
  source?: 'uploader' | 'lrclib' | 'lyrics_ovh';
}
