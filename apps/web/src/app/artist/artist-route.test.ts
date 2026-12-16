import { describe, expect, it } from 'vitest';
import { legacyArtistRedirectPath } from './artist-route';

describe('legacyArtistRedirectPath', () => {
  it('permanently redirects a legacy artist name to the random id URL', () => {
    expect(legacyArtistRedirectPath('Diljit Dosanjh', 'abc123def456')).toBe(
      '/artist/abc123def456',
    );
  });

  it('does not redirect the canonical id URL', () => {
    expect(legacyArtistRedirectPath('abc123def456', 'abc123def456')).toBeNull();
  });
});
