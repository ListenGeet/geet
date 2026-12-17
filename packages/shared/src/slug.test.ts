import { describe, expect, it } from 'vitest';
import { entityIdFromSlug, slugify, slugWithId } from './slug';

describe('SEO slugs', () => {
  it('normalizes accents, punctuation, and whitespace', () => {
    expect(slugify('  Café & Friends!  ')).toBe('cafe-friends');
  });

  it('uses the existing Indic romanization for supported scripts', () => {
    expect(slugify('राम')).toBe('raam');
  });

  it('uses a stable fallback when a name has no slug characters', () => {
    expect(slugify('🎵')).toBe('item');
  });

  it('appends a short entity id and rejects malformed ids', () => {
    expect(slugWithId('Song Title', 'a1b2c3d4e5f6')).toBe('song-title-a1b2c3d4e5f6');
    expect(() => slugWithId('Song Title', 'not-an-id')).toThrow(
      'Entity ID must be 12 lowercase letters or digits',
    );
  });

  it('extracts IDs from canonical slugs and accepts bare IDs', () => {
    expect(entityIdFromSlug('song-title-a1b2c3d4e5f6')).toBe('a1b2c3d4e5f6');
    expect(entityIdFromSlug('a1b2c3d4e5f6')).toBe('a1b2c3d4e5f6');
    expect(entityIdFromSlug('song-title')).toBeNull();
  });
});
