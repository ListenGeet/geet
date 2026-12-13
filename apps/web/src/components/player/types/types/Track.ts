/* eslint-disable */
// @ts-nocheck
export interface Track {
  id: string;
  title: string;
  artist: string;
  album?: string | null;
  language?: string | null;
  genre?: string | null;
  durationMs?: number | null;
  waveform?: number[] | null;
  coverUrl?: string;
  audioUrl?: string;
}
