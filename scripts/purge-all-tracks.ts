import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { createClient } from '@supabase/supabase-js';
import { coverKey, incomingKey, trackFileKey } from '../packages/shared/src/storage';
import { storage } from '../apps/api/src/lib/storage';

type Track = { id: string; uploader_id: string | null };
type TrackFile = { path: string };

const PAGE_SIZE = 500;
const DELETE_BATCH_SIZE = 100;
const CONFIRMATION = 'DELETE ALL SONGS';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceRoleKey) {
  throw new Error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment.');
}

const client = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function loadTracks(): Promise<Track[]> {
  const tracks: Track[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await client
      .from('tracks')
      .select('id,uploader_id')
      .order('id')
      .range(offset, offset + PAGE_SIZE - 1);
    if (error) throw new Error(`Could not list tracks: ${error.message}`);
    tracks.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return tracks;
  }
}

async function loadStorageKeys(tracks: Track[]): Promise<string[]> {
  const keys = new Set<string>();
  const ids = tracks.map(({ id }) => id);

  for (const track of tracks) {
    if (track.uploader_id) keys.add(incomingKey(track.uploader_id, track.id));
    keys.add(trackFileKey(track.id, 'full'));
    keys.add(trackFileKey(track.id, 'preview'));
    keys.add(coverKey(track.id));
  }

  for (let offset = 0; offset < ids.length; offset += DELETE_BATCH_SIZE) {
    const batch = ids.slice(offset, offset + DELETE_BATCH_SIZE);
    const { data, error } = await client.from('track_files').select('path').in('track_id', batch);
    if (error) throw new Error(`Could not list track files: ${error.message}`);
    for (const file of (data ?? []) as TrackFile[]) keys.add(file.path);
  }

  return [...keys];
}

async function confirmPurge(): Promise<boolean> {
  const confirmationArg = process.argv.find((arg) => arg.startsWith('--confirm='));
  if (confirmationArg) return confirmationArg.slice('--confirm='.length) === CONFIRMATION;
  if (!stdin.isTTY) {
    throw new Error(
      `Purge requires an interactive terminal or --confirm=${CONFIRMATION} for explicit confirmation.`,
    );
  }
  const prompt = createInterface({ input: stdin, output: stdout });
  try {
    const answer = await prompt.question(
      `Type "${CONFIRMATION}" to permanently purge the Geet catalogue: `,
    );
    return answer === CONFIRMATION;
  } finally {
    prompt.close();
  }
}

async function main() {
  const tracks = await loadTracks();
  if (tracks.length === 0) {
    console.log('No tracks found; nothing to purge.');
    return;
  }

  const keys = await loadStorageKeys(tracks);
  console.log(`Tracks to delete: ${tracks.length}`);
  console.log(`Storage objects to remove: ${keys.length}`);
  console.log(
    'Track-linked rows will be removed by database cascade; nullable song references will be cleared.',
  );

  if (!process.argv.includes('--apply')) {
    console.log(
      'Dry run only. Re-run with --apply to permanently delete these tracks and objects.',
    );
    return;
  }

  if (!(await confirmPurge())) {
    console.log('Confirmation did not match; nothing was deleted.');
    return;
  }

  const fileStorage = storage();
  for (let offset = 0; offset < keys.length; offset += DELETE_BATCH_SIZE) {
    await fileStorage.remove(keys.slice(offset, offset + DELETE_BATCH_SIZE));
    console.log(
      `Removed storage objects: ${Math.min(offset + DELETE_BATCH_SIZE, keys.length)}/${keys.length}`,
    );
  }

  for (let offset = 0; offset < tracks.length; offset += DELETE_BATCH_SIZE) {
    const ids = tracks.slice(offset, offset + DELETE_BATCH_SIZE).map(({ id }) => id);
    const { error } = await client.from('tracks').delete().in('id', ids);
    if (error) throw new Error(`Track-row deletion failed: ${error.message}`);
    console.log(
      `Deleted track rows: ${Math.min(offset + DELETE_BATCH_SIZE, tracks.length)}/${tracks.length}`,
    );
  }

  console.log('Catalogue purge complete.');
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Catalogue purge failed.');
  process.exitCode = 1;
});
