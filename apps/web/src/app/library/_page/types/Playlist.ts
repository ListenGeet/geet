/* eslint-disable */
// @ts-nocheck
type Playlist = {
  id: string;
  name: string;
  kind: string;
  playlist_tracks?: { track_id: string; position: number; tracks: Track | null }[];
};
