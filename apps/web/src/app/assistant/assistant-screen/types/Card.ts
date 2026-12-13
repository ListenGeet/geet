/* eslint-disable */
// @ts-nocheck
type Card = {
  tracks?: Track[];
  play?: Track[];
  proposal?: {
    action: 'create' | 'add';
    name?: string;
    playlistId?: string;
    playlistName?: string;
    tracks: Track[];
  };
};
