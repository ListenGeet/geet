import { slugWithId } from '@geet/shared';

export function legacyArtistRedirectPath(
  requested: string,
  artistId: string,
  artistName: string,
): string | null {
  const canonicalSlug = slugWithId(artistName, artistId);
  return requested === canonicalSlug ? null : `/artist/${canonicalSlug}`;
}
