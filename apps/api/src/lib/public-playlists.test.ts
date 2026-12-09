import { describe, expect, it } from 'vitest';
import {
  availablePlaylistTracks,
  canReadSharedPlaylist,
  isIndexablePlaylist,
  isPlaylistVisibility,
} from './public-playlists';

describe('public playlist visibility', () => {
  it('allows only public and unlisted playlists in public reads', () => {
    expect(canReadSharedPlaylist('private')).toBe(false);
    expect(canReadSharedPlaylist('unlisted')).toBe(true);
    expect(canReadSharedPlaylist('public')).toBe(true);
  });

  it('indexes only public playlists and validates visibility changes', () => {
    expect(isIndexablePlaylist('private')).toBe(false);
    expect(isIndexablePlaylist('unlisted')).toBe(false);
    expect(isIndexablePlaylist('public')).toBe(true);
    expect(['private', 'unlisted', 'public'].every(isPlaylistVisibility)).toBe(true);
    expect(isPlaylistVisibility('everyone')).toBe(false);
  });

  it('filters unavailable tracks and preserves playlist order', () => {
    const rows = [
      { position: 1, tracks: { id: 'hidden', status: 'hidden' } },
      { position: 3, tracks: { id: 'third', status: 'ready' } },
      { position: 2, tracks: { id: 'removed', status: 'removed' } },
      { position: 0, tracks: { id: 'first', status: 'ready' } },
      { position: 4, tracks: null },
    ];
    expect(availablePlaylistTracks(rows).map((row) => row.tracks.id)).toEqual(['first', 'third']);
  });
});
