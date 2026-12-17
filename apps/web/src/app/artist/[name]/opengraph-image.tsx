import type { Track } from '@/components/player/types';
import {
  fetchOpenGraphData,
  getOpenGraphApiBaseUrl,
  renderOpenGraphFallback,
  renderOpenGraphImage,
} from '@/lib/opengraph-image';

type ArtistData = { name: string; imageUrl?: string | null; tracks: Track[] };

export const alt = 'Artist on ListenGeet';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const key = decodeURIComponent(name);
  const apiBaseUrl = getOpenGraphApiBaseUrl();
  if (!apiBaseUrl) return renderOpenGraphFallback();

  const artist = await fetchOpenGraphData<ArtistData>(`/api/artists/${encodeURIComponent(key)}`);
  if (!artist) return renderOpenGraphFallback();
  return renderOpenGraphImage({
    title: artist.name,
    subtitle: 'Artist on ListenGeet',
    coverUrl: artist.imageUrl ?? artist.tracks[0]?.coverUrl,
    apiBaseUrl,
  });
}
