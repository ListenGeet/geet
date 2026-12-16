export function legacyArtistRedirectPath(requested: string, artistId: string): string | null {
  return requested === artistId ? null : `/artist/${encodeURIComponent(artistId)}`;
}
