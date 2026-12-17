import type { Track } from '@/components/player/types';
import {
  fetchOpenGraphData,
  getOpenGraphApiBaseUrl,
  renderOpenGraphFallback,
  renderOpenGraphImage,
} from '@/lib/opengraph-image';

type Album = { title: string; artist: string; tracks: Track[] };

export const alt = 'Album on ListenGeet';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const apiBaseUrl = getOpenGraphApiBaseUrl();
  if (!apiBaseUrl) return renderOpenGraphFallback();

  const album = await fetchOpenGraphData<Album>(`/api/albums/${encodeURIComponent(slug)}`);
  if (!album) return renderOpenGraphFallback();
  return renderOpenGraphImage({
    title: album.title,
    subtitle: `by ${album.artist}`,
    coverUrl: album.tracks[0]?.coverUrl,
    apiBaseUrl,
  });
}
