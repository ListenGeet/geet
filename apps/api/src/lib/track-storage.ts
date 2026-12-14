import { coverKey, incomingKey, trackFileKey } from '@geet/shared';
import { db } from './db';
import { removeTrack } from './repo';
import { storage } from './storage';

export async function trackStoragePaths(trackId: string, uploaderId?: string | null) {
  const { data: track, error: trackError } = await db()
    .from('tracks')
    .select('uploader_id')
    .eq('id', trackId)
    .maybeSingle();
  if (trackError) throw new Error(`track storage owner: ${trackError.message}`);
  const { data: files, error } = await db()
    .from('track_files')
    .select('path')
    .eq('track_id', trackId);
  if (error) throw new Error(`track storage files: ${error.message}`);

  const ownerId = uploaderId ?? track?.uploader_id;
  return [
    trackFileKey(trackId, 'full'),
    trackFileKey(trackId, 'preview'),
    coverKey(trackId),
    ...(ownerId ? [incomingKey(ownerId, trackId)] : []),
    ...(files ?? []).map((file) => file.path),
  ];
}

export async function removeStoredTrackPaths(paths: string[]) {
  const uniquePaths = [...new Set(paths)];
  if (uniquePaths.length) await storage().remove(uniquePaths);
}

export async function removeStoredTrackPathsWithRetry(paths: string[]) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      await removeStoredTrackPaths(paths);
      return;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

export async function removeTrackObjects(trackId: string, adminId: string) {
  const paths = await trackStoragePaths(trackId);
  const storedPaths = await removeTrack(trackId, adminId);
  await removeStoredTrackPaths([...paths, ...storedPaths]);
}
