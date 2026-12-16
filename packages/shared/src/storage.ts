const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const ANDROID_PACKAGE = 'com.listengeet.app';
export const ANDROID_DOWNLOAD_URL =
  process.env.NEXT_PUBLIC_ANDROID_DOWNLOAD_URL ||
  'https://github.com/listengeet/geet/releases/download/android-latest/geet.apk';

export function mediaUrl(key: string): string {
  const base =
    process.env.NEXT_PUBLIC_MEDIA_URL ||
    process.env.EXPO_PUBLIC_MEDIA_URL ||
    'https://media.listengeet.com';
  return `${base.replace(/\/+$/, '')}/${key.replace(/^\/+/, '')}`;
}

export function mediaKey(value: string): string {
  let path = value;
  if (/^https?:\/\//i.test(value)) path = new URL(value).pathname;
  const key = path
    .replace(/^\/+/, '')
    .match(/(?:^|\/)(covers\/[^/]+|tracks\/[^/]+\/preview\.m4a)$/)?.[1];
  if (!key) throw new Error('Invalid media key');
  return key;
}

export function incomingKey(userId: string, trackId: string): string {
  if (!uuid.test(userId) || !uuid.test(trackId)) throw new Error('Invalid storage id');
  return `incoming/${userId}/${trackId}`;
}

export function trackFileKey(trackId: string, kind: 'full' | 'preview'): string {
  if (!uuid.test(trackId)) throw new Error('Invalid storage id');
  if (kind !== 'full' && kind !== 'preview') throw new Error('Invalid storage kind');
  return `tracks/${trackId}/${kind}.m4a`;
}

export function trackMediaKey(trackId: string, kind: 'full' | 'preview'): string {
  return trackFileKey(trackId, kind);
}

export function fullTrackUrl(trackId: string, pass: string): string {
  return `${mediaUrl(trackMediaKey(trackId, 'full'))}?t=${encodeURIComponent(pass)}`;
}

export function coverKey(trackId: string): string {
  if (!uuid.test(trackId)) throw new Error('Invalid storage id');
  return `covers/${trackId}.jpg`;
}
