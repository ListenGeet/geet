import * as FS from 'expo-file-system/legacy';
import { ApiError, assetUrl, catalogueApi, errorMessage, type Api, type Track } from '@/api';
import {
  isNoSpaceError,
  isSuccessfulHttpStatus,
  nextToStart,
  removeItem,
  upsertItem,
  type OfflineItem,
} from './model';
import { offlineDb } from './db';
import { useOfflineStore } from './store';
import { isPlayableMediaUrl } from '@/player/grant';

/**
 * Saves songs for offline listening (doc 06). Signed-in only. Flow per song:
 * `GET /api/downloads/{id}` -> signed full-audio URL -> download with progress -> cover (optional)
 * -> lyrics (cached) -> SQLite row. At most 2 downloads run at once.
 * Limitation: Android has no free background download in Expo; if the app is killed mid-download
 * the row shows Retry. Foreground and short backgrounding work.
 */
const root = () => `${FS.documentDirectory}offline/`;
const set = useOfflineStore.setState;
const get = useOfflineStore.getState;
const LIMIT = 2;
const queue: { track: Track; api: Api; done: (e?: unknown) => void }[] = [];
let running = 0;
const resumables = new Map<string, FS.DownloadResumable>();

export interface DownloadHooks {
  toast: (message: string) => void;
  noSpace: string;
}

async function ensureDirs(): Promise<void> {
  await FS.makeDirectoryAsync(`${root()}audio`, { intermediates: true }).catch(() => undefined);
  await FS.makeDirectoryAsync(`${root()}covers`, { intermediates: true }).catch(() => undefined);
}

/** Loads the index into memory and drops rows whose file has gone missing. */
export async function hydrate(): Promise<void> {
  await ensureDirs();
  const rows = await offlineDb.all();
  const good: OfflineItem[] = [];
  for (const row of rows) {
    const info = await FS.getInfoAsync(row.audioUri).catch(() => null);
    if (info?.exists) good.push(row);
    else await offlineDb.remove(row.id);
  }
  set({ hydrated: true, items: good, bytes: good.reduce((n, i) => n + i.bytes, 0) });
}

async function saveOne(track: Track, api: Api): Promise<void> {
  await ensureDirs();
  const grant = await api<{ url: string }>(`/api/downloads/${track.id}`);
  if (!isPlayableMediaUrl(grant.url)) throw new Error('The media URL is unavailable.');
  const audioUri = `${root()}audio/${track.id}.m4a`;
  const task = FS.createDownloadResumable(grant.url, audioUri, {}, (p) => {
    if (p.totalBytesExpectedToWrite > 0) {
      const pct = Math.min(
        99,
        Math.round((p.totalBytesWritten / p.totalBytesExpectedToWrite) * 100),
      );
      set((s) => ({ progress: { ...s.progress, [track.id]: pct } }));
    }
  });
  resumables.set(track.id, task);
  const result = await task.downloadAsync();
  resumables.delete(track.id);
  if (!result || !isSuccessfulHttpStatus(result.status))
    throw new Error('Could not save this song.');
  const info = await FS.getInfoAsync(audioUri);
  const bytes = info.exists ? info.size : 0;

  // Cover is optional: a failure here never fails the song.
  let coverUri: string | null = null;
  const coverUrl = assetUrl(track.coverUrl);
  if (coverUrl) {
    try {
      const to = `${root()}covers/${track.id}.jpg`;
      const res = await FS.downloadAsync(coverUrl, to);
      if (isSuccessfulHttpStatus(res.status)) coverUri = to;
      else await FS.deleteAsync(to, { idempotent: true }).catch(() => undefined);
    } catch {
      /* optional */
    }
  }
  // Lyrics are cached too, so the lyrics view works offline.
  try {
    const lyrics = await api<{ lyrics: unknown }>(`/api/lyrics/${track.id}`);
    await offlineDb.putLyrics(track.id, JSON.stringify(lyrics));
  } catch {
    /* optional */
  }

  const item: OfflineItem = {
    id: track.id,
    title: track.title,
    artist: track.artist,
    album: track.album ?? null,
    language: track.language ?? null,
    durationMs: track.durationMs ?? null,
    waveform: track.waveform ?? null,
    audioUri,
    coverUri,
    bytes,
    savedAt: new Date().toISOString(),
  };
  await offlineDb.put(item);
  set((s) => {
    const items = upsertItem(s.items, item);
    const { [track.id]: _p, ...progress } = s.progress;
    const { [track.id]: _f, ...failed } = s.failed;
    const { [track.id]: _t, ...pending } = s.pending;
    return { items, progress, failed, pending, bytes: items.reduce((n, i) => n + i.bytes, 0) };
  });
}

function pump(hooks: DownloadHooks): void {
  const startIds = nextToStart(
    queue.map((q) => q.track.id),
    running,
    LIMIT,
  );
  for (const id of startIds) {
    const idx = queue.findIndex((q) => q.track.id === id);
    const job = queue.splice(idx, 1)[0]!;
    running++;
    saveOne(job.track, job.api)
      .then(() => job.done())
      .catch(async (err) => {
        await FS.deleteAsync(`${root()}audio/${job.track.id}.m4a`, { idempotent: true }).catch(
          () => undefined,
        );
        set((s) => {
          const { [job.track.id]: _p, ...progress } = s.progress;
          return { progress, failed: { ...s.failed, [job.track.id]: true } };
        });
        hooks.toast(
          isNoSpaceError(err)
            ? hooks.noSpace
            : err instanceof ApiError
              ? errorMessage(err)
              : 'Could not save this song. Try again when online.',
        );
        job.done(err);
      })
      .finally(() => {
        running--;
        pump(hooks);
      });
  }
}

/** Starts (or retries) a download. Resolves when the song is saved or has failed. */
export function download(track: Track, api: Api, hooks: DownloadHooks): Promise<void> {
  const s = get();
  if (
    s.items.some((i) => i.id === track.id) ||
    s.progress[track.id] !== undefined ||
    queue.some((q) => q.track.id === track.id)
  ) {
    return Promise.resolve();
  }
  set((st) => {
    const { [track.id]: _f, ...failed } = st.failed;
    return {
      failed,
      progress: { ...st.progress, [track.id]: 0 },
      pending: { ...st.pending, [track.id]: track },
    };
  });
  return new Promise<void>((resolve) => {
    queue.push({ track, api, done: () => resolve() });
    pump(hooks);
  });
}

export async function cancelDownload(id: string): Promise<void> {
  await resumables
    .get(id)
    ?.pauseAsync()
    .catch(() => undefined);
  resumables.delete(id);
}

export async function removeDownload(id: string): Promise<void> {
  const item = get().items.find((i) => i.id === id);
  if (item) {
    await FS.deleteAsync(item.audioUri, { idempotent: true }).catch(() => undefined);
    if (item.coverUri)
      await FS.deleteAsync(item.coverUri, { idempotent: true }).catch(() => undefined);
  }
  await offlineDb.remove(id);
  set((s) => {
    const items = removeItem(s.items, id);
    return { items, bytes: items.reduce((n, i) => n + i.bytes, 0) };
  });
}

export async function removeAllDownloads(): Promise<void> {
  await FS.deleteAsync(root(), { idempotent: true }).catch(() => undefined);
  await offlineDb.clear();
  await ensureDirs();
  set({ items: [], progress: {}, failed: {}, pending: {}, bytes: 0 });
}

/**
 * Takedown purge (doc 06): when online, ask the API which saved songs are no longer in the
 * catalogue and delete them from this device. Checked in batches of 100.
 */
export async function purgeRemoved(api: Api): Promise<number> {
  const ids = get().items.map((i) => i.id);
  let removed = 0;
  for (let i = 0; i < ids.length; i += 100) {
    const batch = ids.slice(i, i + 100);
    try {
      const res = await catalogueApi(api).checkDownloads(batch);
      for (const id of res.removed) {
        await removeDownload(id);
        removed++;
      }
    } catch {
      return removed;
    }
  }
  return removed;
}

/** Downloads belong to one account: a different account signing in wipes the previous one's files. */
export async function bindOwner(profileId: string): Promise<void> {
  const owner = await offlineDb.getMeta('owner');
  if (owner && owner !== profileId) await removeAllDownloads();
  await offlineDb.setMeta('owner', profileId);
}

export async function freeSpaceBytes(): Promise<number | null> {
  try {
    return await FS.getFreeDiskStorageAsync();
  } catch {
    return null;
  }
}

/** Cached lyrics for offline use. */
export const cachedLyrics = (id: string): Promise<string | null> => offlineDb.getLyrics(id);
