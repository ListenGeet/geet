/* eslint-disable */
// @ts-nocheck
type Playlist = {
  id: string;
  name: string;
  kind: string;
  visibility?: 'private' | 'unlisted' | 'public';
  playlist_tracks: Row[];
};
