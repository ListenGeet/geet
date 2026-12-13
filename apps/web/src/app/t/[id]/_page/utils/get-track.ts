/* eslint-disable */
// @ts-nocheck
async function getTrack(id: string): Promise<{ track: Track } | { status: number } | null> {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
  if (!base) return null;
  const response = await fetch(`${base}/api/tracks/${encodeURIComponent(id)}`, {
    next: { revalidate: 300 },
  }).catch(() => null);
  if (!response) return null;
  if (!response.ok) return { status: response.status };
  const payload = (await response.json()) as { track: Track };
  return { track: payload.track };
}
