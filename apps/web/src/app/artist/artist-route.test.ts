import { describe, expect, it } from 'vitest';
import { legacyArtistRedirectPath } from './artist-route';

describe('legacyArtistRedirectPath', () => {
  it('redirects a legacy artist name to the canonical slug-ID URL', () => {
    expect(legacyArtistRedirectPath('Diljit Dosanjh', 'abc123def456', 'Diljit Dosanjh')).toBe(
      '/artist/diljit-dosanjh-abc123def456',
    );
  });

  it('redirects an old ID-only URL to the canonical slug-ID URL', () => {
    expect(legacyArtistRedirectPath('abc123def456', 'abc123def456', 'Diljit Dosanjh')).toBe(
      '/artist/diljit-dosanjh-abc123def456',
    );
  });

  it('does not redirect the canonical slug-ID URL', () => {
    expect(
      legacyArtistRedirectPath('diljit-dosanjh-abc123def456', 'abc123def456', 'Diljit Dosanjh'),
    ).toBeNull();
  });
});
