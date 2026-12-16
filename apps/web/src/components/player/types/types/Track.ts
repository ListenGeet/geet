/* eslint-disable */
// @ts-nocheck
import type { ArtistRef } from '@geet/shared';

export interface Track {
  id: string;
  title: string;
  artist: string;
  artists?: ArtistRef[];
  album?: string | null;
  language?: string | null;
  genre?: string | null;
  durationMs?: number | null;
  waveform?: number[] | null;
  coverUrl?: string;
  audioUrl?: string;
}
