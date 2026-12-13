/* eslint-disable */
// @ts-nocheck
async function getAlbum(slug: string): Promise<Album | null> {
  const api = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
  if (!api) return null;
  const response = await fetch(`${api}/api/albums/${encodeURIComponent(slug)}`, {
    next: { revalidate: 300 },
  }).catch(() => null);
  if (!response?.ok) return null;
  return response.json() as Promise<Album>;
}
