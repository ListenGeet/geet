import type { Api } from './client';
import type { Track } from './types';
import type { PlaylistRow, Visibility } from '@/lib/playlist';

export interface HistoryItem {
  id: string;
  track_id: string;
  played_at: string;
  tracks: Track | null;
}

export interface UploadItem {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  status: string;
  error: string | null;
  created_at: string;
}

export interface CreatedUpload {
  trackId: string;
  uploadUrl?: string;
  method?: string;
  headers?: Record<string, string>;
  duplicate?: boolean;
  status?: string;
  title?: string;
  artist?: string;
}

/** Shapes follow the route handlers (docs/CHANGES: the code wins). */
export const libraryApi = (api: Api) => ({
  favourites: () => api<{ items: { track_id: string; tracks: Track | null }[] }>('/api/favorites'),
  setFavourite: (trackId: string, on: boolean) =>
    api('/api/favorites', { method: on ? 'POST' : 'DELETE', body: { trackId } }),
  history: (limit = 100) => api<{ items: HistoryItem[] }>(`/api/history?limit=${limit}`),
  clearHistory: () => api('/api/history', { method: 'DELETE' }),
  playlists: () => api<{ items: PlaylistRow[] }>('/api/playlists'),
  createPlaylist: (name: string) =>
    api<{ id: string; name: string }>('/api/playlists', { method: 'POST', body: { name } }),
  renamePlaylist: (id: string, name: string) =>
    api('/api/playlists', { method: 'PATCH', body: { id, name } }),
  /** Reorder: the full ordered id list replaces the playlist (max 500, no duplicates). */
  reorderPlaylist: (id: string, trackIds: string[]) =>
    api('/api/playlists', { method: 'PATCH', body: { id, trackIds } }),
  setVisibility: (id: string, visibility: Visibility) =>
    api('/api/playlists', { method: 'PATCH', body: { id, visibility } }),
  /** Unlisted or public playlists, readable by anyone (guests included). */
  publicPlaylist: (id: string) =>
    api<{
      id: string;
      name: string;
      visibility: 'public' | 'unlisted';
      updatedAt: string;
      tracks: (Track & { position: number })[];
    }>(`/api/public/playlists/${id}`),
  deletePlaylist: (id: string) => api('/api/playlists', { method: 'DELETE', body: { id } }),
  addToPlaylist: (id: string, trackId: string) =>
    api(`/api/playlists/${id}/tracks`, { method: 'POST', body: { trackId } }),
  removeFromPlaylist: (id: string, trackId: string) =>
    api(`/api/playlists/${id}/tracks`, { method: 'DELETE', body: { trackId } }),
  uploads: () => api<{ items: UploadItem[]; canUpload: boolean }>('/api/uploads'),
  createUpload: (body: {
    fileName: string;
    size: number;
    contentType: string;
    title: string;
    artist: string;
    album?: string;
    credits?: {
      composer?: string;
      lyricist?: string;
      producer?: string;
      music_director?: string;
    };
    sourceSha256?: string;
  }) => api<CreatedUpload>('/api/uploads', { method: 'POST', body }),
  completeUpload: (trackId: string) =>
    api<{ queued?: boolean; dispatched?: boolean }>(`/api/uploads/${trackId}/complete`, {
      method: 'POST',
    }),
  uploadStatus: (trackId: string) =>
    api<{ status: string; error?: string | null }>(`/api/uploads/${trackId}`),
  retryUpload: (trackId: string) => api(`/api/uploads/${trackId}/retry`, { method: 'POST' }),
  deleteUpload: (trackId: string) => api(`/api/uploads/${trackId}`, { method: 'DELETE' }),
});
