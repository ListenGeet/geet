/* eslint-disable */
// @ts-nocheck
export type HomeData = {
  newTracks: Track[];
  popular: Track[];
  artists: { artist: string; artistKey: string; artistId: string; plays: number }[];
  promos?: {
    id: string;
    kicker: string;
    title: string;
    buttonLabel: string;
    imageUrl: string;
    link: string;
  }[];
  personalized?: boolean;
  jumpBack?: Track[];
  dailyMixes?: { id: string; name: string; tracks: Track[] }[];
  artistsYouLike?: {
    artist: string;
    artistKey: string;
    artistId: string;
    coverUrl: string;
  }[];
};
