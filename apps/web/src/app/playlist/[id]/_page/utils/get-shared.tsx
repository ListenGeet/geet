/* eslint-disable */
// @ts-nocheck
async function getShared(id: string): Promise<SharedPlaylist | null> {
  const api = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
  if (!api) return null;
  const response = await fetch(`${api}/api/public/playlists/${encodeURIComponent(id)}`, {
    next: { revalidate: 120 },
  }).catch(() => null);
  if (!response?.ok) return null;
  return response.json() as Promise<SharedPlaylist>;
}
