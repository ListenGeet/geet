/* eslint-disable */
// @ts-nocheck
const favoriteCache: {
  profileId: string | null;
  ids: Set<string> | null;
  pending: Promise<Set<string>> | null;
} = { profileId: null, ids: null, pending: null };
