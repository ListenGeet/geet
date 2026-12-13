/* eslint-disable */
// @ts-nocheck
type SharedPlaylist = {
  id: string;
  name: string;
  visibility: 'public' | 'unlisted';
  tracks: (Track & { position: number })[];
};
