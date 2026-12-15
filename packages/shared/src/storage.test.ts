import { describe, expect, it, vi } from 'vitest';
import { coverKey, incomingKey, mediaKey, mediaUrl, trackFileKey } from './storage';

describe('storage keys', () => {
  const user = '00000000-0000-4000-8000-000000000001';
  const track = '00000000-0000-4000-8000-000000000002';

  it('keeps uploads and processed files under the documented prefixes', () => {
    expect(incomingKey(user, track)).toBe(`incoming/${user}/${track}`);
    expect(trackFileKey(track, 'full')).toBe(`tracks/${track}/full.m4a`);
    expect(trackFileKey(track, 'preview')).toBe(`tracks/${track}/preview.m4a`);
    expect(coverKey(track)).toBe(`covers/${track}.jpg`);
  });

  it('rejects keys built from untrusted path segments', () => {
    expect(() => incomingKey('../user', track)).toThrow('Invalid storage id');
    expect(() => trackFileKey(track, 'full;delete' as 'full')).toThrow('Invalid storage kind');
  });

  it('builds media URLs without changing the object key', () => {
    vi.stubEnv('NEXT_PUBLIC_MEDIA_URL', 'https://media.listengeet.com/');
    expect(mediaUrl('/covers/cover.jpg')).toBe('https://media.listengeet.com/covers/cover.jpg');
    vi.unstubAllEnvs();
  });

  it('extracts media keys from legacy absolute storage URLs', () => {
    expect(
      mediaKey(
        'https://project.supabase.co/storage/v1/object/sign/audio/tracks/track-id/preview.m4a?token=old',
      ),
    ).toBe('tracks/track-id/preview.m4a');
    expect(mediaKey('/covers/track-id.jpg')).toBe('covers/track-id.jpg');
    expect(() => mediaKey('https://storage.example.test/full.m4a')).toThrow('Invalid media key');
  });
});
