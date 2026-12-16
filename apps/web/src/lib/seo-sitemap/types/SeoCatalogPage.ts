/* eslint-disable */
// @ts-nocheck
export type SeoCatalogPage = {
  count: number;
  tracks: { id: string; lastModified: string }[];
  artists: (string | { id: string; key: string; lastModified: string })[];
  albums?: { slug: string; lastModified: string }[];
  playlists?: { id: string; lastModified: string }[];
};
