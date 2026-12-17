import type { Track } from '@/components/player/types';
import {
  fetchOpenGraphData,
  getOpenGraphApiBaseUrl,
  renderOpenGraphFallback,
  renderOpenGraphImage,
} from '@/lib/opengraph-image';

type SharedPlaylist = {
  name: string;
  visibility: 'public' | 'unlisted';
  owner?: { username: string | null; displayName: string | null } | null;
  tracks: (Track & { position: number })[];
};

export const alt = 'Public playlist on ListenGeet';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const apiBaseUrl = getOpenGraphApiBaseUrl();
  if (!apiBaseUrl) return renderOpenGraphFallback();

  const playlist = await fetchOpenGraphData<SharedPlaylist>(
    `/api/public/playlists/${encodeURIComponent(id)}`,
  );
  if (!playlist || playlist.visibility !== 'public') return renderOpenGraphFallback();

  const owner =
    playlist.owner?.displayName?.trim() ||
    (playlist.owner?.username ? `@${playlist.owner.username}` : null);
  return renderOpenGraphImage({
    title: playlist.name,
    subtitle: owner ? `by ${owner}` : 'Public playlist',
    coverUrl: playlist.tracks[0]?.coverUrl,
    apiBaseUrl,
  });
}
