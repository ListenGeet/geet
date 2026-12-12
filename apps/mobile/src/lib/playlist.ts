/** Moves one item and returns a new array (drag-reorder in playlists). */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || from >= list.length) return list;
  const target = Math.max(0, Math.min(to, list.length - 1));
  const copy = list.slice();
  const [moved] = copy.splice(from, 1);
  copy.splice(target, 0, moved!);
  return copy;
}

export const PLAYLIST_NAME_MAX = 100;

/** Same rule as the API: 1 to 100 characters after trimming. Returns the trimmed name or null. */
export function cleanPlaylistName(raw: string): string | null {
  const name = raw.trim();
  return name.length > 0 && name.length <= PLAYLIST_NAME_MAX ? name : null;
}

export type Visibility = 'private' | 'unlisted' | 'public';
export const VISIBILITIES: Visibility[] = ['private', 'unlisted', 'public'];

/** Only unlisted and public playlists can be read through a link (`GET /api/public/playlists/{id}`). */
export const isShareable = (v: Visibility | undefined): boolean =>
  v === 'unlisted' || v === 'public';

export interface PlaylistRow {
  id: string;
  name: string;
  kind: 'user' | 'mix' | string;
  visibility?: Visibility;
  mix_index?: number | null;
  updated_at: string;
  created_at: string;
  playlist_tracks: { track_id: string; position: number; tracks: import('@/api').Track | null }[];
}

/** Tracks of a playlist in position order, skipping rows whose song was taken down. */
export function playlistTracks(p: PlaylistRow): import('@/api').Track[] {
  return [...p.playlist_tracks]
    .sort((a, b) => a.position - b.position)
    .map((r) => r.tracks)
    .filter((t): t is import('@/api').Track => !!t);
}
