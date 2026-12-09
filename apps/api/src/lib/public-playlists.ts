export type PlaylistVisibility = 'private' | 'unlisted' | 'public';
export type SharedPlaylistTrack<T extends { status?: string } = { status?: string }> = {
  position: number;
  tracks: T | null;
};

export function canReadSharedPlaylist(
  visibility: string,
): visibility is Exclude<PlaylistVisibility, 'private'> {
  return visibility === 'public' || visibility === 'unlisted';
}

export function isIndexablePlaylist(visibility: string): boolean {
  return visibility === 'public';
}

export function isPlaylistVisibility(value: unknown): value is PlaylistVisibility {
  return value === 'private' || value === 'unlisted' || value === 'public';
}

export function availablePlaylistTracks<T extends { status?: string }>(
  rows: SharedPlaylistTrack<T>[],
) {
  return rows
    .filter((row): row is SharedPlaylistTrack<T> & { tracks: T } => row.tracks?.status === 'ready')
    .sort((a, b) => a.position - b.position);
}
