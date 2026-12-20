import { describe, expect, it, vi } from 'vitest';
import {
  coverKey,
  fullTrackUrl,
  incomingKey,
  mediaKey,
  mediaUrl,
  ANDROID_PACKAGE,
  trackFileKey,
  trackMediaKey,
} from './storage';

describe('storage keys', () => {
  const user = '00000000-0000-4000-8000-000000000001';
  const track = '00000000-0000-4000-8000-000000000002';

  it('exports the Android package and release download URL', () => {
    expect(ANDROID_PACKAGE).toBe('com.listengeet.app');
  });

  it('uses the release download URL by default', async () => {
    vi.stubEnv('NEXT_PUBLIC_ANDROID_DOWNLOAD_URL', '');
    vi.resetModules();
    const storage = await import('./storage');
    expect(storage.ANDROID_DOWNLOAD_URL).toBe(
      'https://github.com/listengeet/geet/releases/download/android-stable/geet.apk',
    );
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('allows the Android download URL to be overridden by the public env variable', async () => {
    vi.stubEnv('NEXT_PUBLIC_ANDROID_DOWNLOAD_URL', 'https://downloads.example/geet.apk');
    vi.resetModules();
    const storage = await import('./storage');
    expect(storage.ANDROID_DOWNLOAD_URL).toBe('https://downloads.example/geet.apk');
    vi.unstubAllEnvs();
    vi.resetModules();
  });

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

  it('resolves Expo media URL and falls back to the default media host', () => {
    vi.stubEnv('NEXT_PUBLIC_MEDIA_URL', '');
    vi.stubEnv('EXPO_PUBLIC_MEDIA_URL', 'https://expo-media.example/');
    expect(mediaUrl('/covers/cover.jpg')).toBe('https://expo-media.example/covers/cover.jpg');
    vi.stubEnv('EXPO_PUBLIC_MEDIA_URL', '');
    expect(mediaUrl('/covers/cover.jpg')).toBe('https://media.listengeet.com/covers/cover.jpg');
    vi.unstubAllEnvs();
  });

  it('builds direct preview and signed full-track URLs', () => {
    vi.stubEnv('NEXT_PUBLIC_MEDIA_URL', 'https://media.listengeet.com');
    expect(trackMediaKey(track, 'preview')).toBe(`tracks/${track}/preview.m4a`);
    expect(fullTrackUrl(track, 'a.b+ c')).toBe(
      `https://media.listengeet.com/tracks/${track}/full.m4a?t=a.b%2B%20c`,
    );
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
