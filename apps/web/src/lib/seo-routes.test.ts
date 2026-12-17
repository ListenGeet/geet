import { describe, expect, it } from 'vitest';
import { albumPath, artistPath, songPath } from './seo-routes';

describe('canonical catalogue paths', () => {
  it('creates slug-ID song paths and retains a legacy fallback without a public ID', () => {
    expect(songPath({ id: 'track-uuid', publicId: 'abc123def456', title: 'Test Song' })).toBe(
      '/song/test-song-abc123def456',
    );
    expect(songPath({ id: 'track-uuid', title: 'Test Song' })).toBe('/t/track-uuid');
  });

  it('creates slug-ID artist and album paths', () => {
    expect(artistPath({ id: 'abc123def456', name: 'Diljit Dosanjh' })).toBe(
      '/artist/diljit-dosanjh-abc123def456',
    );
    expect(albumPath('Test Album', 'abc123def456')).toBe('/album/test-album-abc123def456');
  });
});
