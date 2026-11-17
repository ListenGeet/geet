'use client';
import { useApp } from '@/lib/app';
import { useQuery } from '@/lib/query';
import type { Playlist } from '@/lib/types';

/** Your playlists, newest first. One cache key, so the Library tab and the sidebar share a single request. */
export function usePlaylists() {
  const { sb, uid, ready } = useApp();
  return useQuery(
    uid ? `playlists:${uid}` : null,
    async () =>
      ((await sb.from('playlists').select('*').eq('owner', uid!).order('created_at', { ascending: false }))
        .data as Playlist[]) ?? [],
    { staleMs: 5 * 60_000, enabled: ready },
  );
}
