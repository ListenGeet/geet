/* eslint-disable */
// @ts-nocheck
type AdminTrack = {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  language: string | null;
  genre: string | null;
  status: string;
  plays: number;
  duration_ms: number | null;
  error: string | null;
  created_at: string;
  track_files: { kind: string; size_bytes: number | null }[];
};
