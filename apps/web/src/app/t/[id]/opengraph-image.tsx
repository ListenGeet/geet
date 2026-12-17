import type { Track } from '@/components/player/types';
import {
  fetchOpenGraphData,
  getOpenGraphApiBaseUrl,
  renderOpenGraphFallback,
  renderOpenGraphImage,
} from '@/lib/opengraph-image';

export const alt = 'Song on ListenGeet';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const apiBaseUrl = getOpenGraphApiBaseUrl();
  if (!apiBaseUrl) return renderOpenGraphFallback();
  const payload = await fetchOpenGraphData<{ track: Track }>(
    `/api/tracks/${encodeURIComponent(id)}`,
  );
  if (!payload?.track) return renderOpenGraphFallback();
  return renderOpenGraphImage({
    title: payload.track.title,
    subtitle: payload.track.artist,
    coverUrl: payload.track.coverUrl,
    apiBaseUrl,
  });
}
