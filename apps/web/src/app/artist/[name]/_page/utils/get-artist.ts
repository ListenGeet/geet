/* eslint-disable */
// @ts-nocheck
async function getArtist(key: string): Promise<{ artist: ArtistData } | { status: number } | null> {
  const api = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
  if (!api) return null;
  const response = await fetch(`${api}/api/artists/${encodeURIComponent(key)}`, {
    next: { revalidate: 300 },
  }).catch(() => null);
  if (!response) return null;
  if (!response.ok) return { status: response.status };
  return { artist: (await response.json()) as ArtistData };
}
