import type { Api } from './client';
import type {
  AlbumData,
  ArtistPageData,
  HomeData,
  SearchData,
  SearchHistoryItem,
  TopArtist,
  Track,
  DownloadCheckData,
} from './types';

const qs = (params: Record<string, string | undefined>): string => {
  const parts = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}=${encodeURIComponent(v as string)}`);
  return parts.length ? `?${parts.join('&')}` : '';
};

export const catalogueApi = (api: Api) => ({
  home: (language?: string, signal?: AbortSignal) =>
    api<HomeData>(`/api/home${qs({ language })}`, { signal }),
  search: (
    q: string,
    opts: { type?: 'all' | 'songs' | 'artists'; language?: string; signal?: AbortSignal } = {},
  ) =>
    api<SearchData>(`/api/search${qs({ q, type: opts.type ?? 'all', language: opts.language })}`, {
      signal: opts.signal,
    }),
  tracks: (opts: { sort?: 'new' | 'popular'; language?: string; genre?: string; limit?: number }) =>
    api<{ items: Track[]; next: string | null }>(
      `/api/tracks${qs({
        sort: opts.sort,
        language: opts.language,
        genre: opts.genre,
        limit: opts.limit ? String(opts.limit) : undefined,
      })}`,
    ),
  browseLanguages: () => api<{ items: string[] }>('/api/browse/languages'),
  browseGenres: () => api<{ items: string[] }>('/api/browse/genres'),
  topArtists: (languages?: string[], limit = 24) =>
    api<{ items: TopArtist[] }>(
      `/api/artists/top${qs({
        languages: languages?.length ? languages.join(',') : undefined,
        limit: String(limit),
      })}`,
    ),
  checkDownloads: (ids: string[]) =>
    api<DownloadCheckData>(
      `/api/downloads/check?${ids.map((id) => `id=${encodeURIComponent(id)}`).join('&')}`,
    ),
  artist: (idOrKey: string) => api<ArtistPageData>(`/api/artists/${encodeURIComponent(idOrKey)}`),
  album: (slug: string) => api<AlbumData>(`/api/albums/${encodeURIComponent(slug)}`),
  searchHistory: () => api<{ items: SearchHistoryItem[] }>('/api/search/history'),
  saveSearch: (query: string) =>
    api<{ saved: boolean }>('/api/search/history', { method: 'POST', body: { query } }),
  removeSearch: (query: string) =>
    api<{ deleted: boolean }>(`/api/search/history${qs({ q: query })}`, { method: 'DELETE' }),
  clearSearchHistory: () => api<{ deleted: boolean }>('/api/search/history', { method: 'DELETE' }),
});
