/** Offline listening: saved copies live in Cache Storage (served by /sw.js); an index in localStorage lists them. */
import type { Track } from './types';
import { api } from './format';

const KEY = 'lg_offline',
  SEEN = 'lg_last_online',
  CACHE = 'geet-audio-v1';
export type SavedTrack = Pick<Track, 'id' | 'title' | 'artist' | 'album' | 'duration_s' | 'cover_path'> & {
  bytes: number;
  savedAt: number;
};
export type OfflineConfig = { offlineMaxSongs: number; offlineExpiryDays: number };

const read = (): Record<string, SavedTrack> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
};
const write = (v: Record<string, SavedTrack>) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {}
  window.dispatchEvent(new Event('lg-offline'));
};

export const offlineSupported = () =>
  typeof window !== 'undefined' && 'caches' in window && 'serviceWorker' in navigator;
export const listSaved = (): SavedTrack[] =>
  typeof window === 'undefined' ? [] : Object.values(read()).sort((a, b) => b.savedAt - a.savedAt);
export const isSaved = (id: string) => typeof window !== 'undefined' && !!read()[id];
export const offlineUrl = (id: string) => `/offline-audio/${id}`;
/** Saved songs shaped like catalog tracks, so every list/card in the app can show them while offline. */
export const savedAsTracks = (): Track[] =>
  listSaved().map((s) => ({
    id: s.id,
    title: s.title,
    artist: s.artist,
    album: s.album,
    duration_s: s.duration_s,
    cover_path: s.cover_path,
    uploader: '',
    status: 'ready',
    plays: 0,
    created_at: new Date(s.savedAt).toISOString(),
  }));

export async function saveOffline(t: Track, cfg: OfflineConfig) {
  if (!offlineSupported()) throw new Error('This browser can’t save songs for offline listening.');
  const idx = read();
  if (idx[t.id]) return;
  if (Object.keys(idx).length >= cfg.offlineMaxSongs)
    throw new Error(`You can save up to ${cfg.offlineMaxSongs} songs. Remove one to add another.`);
  try {
    await navigator.storage?.persist?.();
  } catch {}
  const { url } = await api<{ url: string }>(`/api/stream/${t.id}?count=1`); // an offline save counts as one full play
  const res = await fetch(url);
  if (!res.ok) throw new Error('Download failed. Check your connection and try again.');
  const blob = await res.blob();
  const est = await navigator.storage?.estimate?.();
  if (est?.quota && est.usage && est.quota - est.usage < blob.size * 1.2)
    throw new Error('Not enough free space on this device.');
  const cache = await caches.open(CACHE);
  await cache.put(offlineUrl(t.id), new Response(blob, { headers: { 'Content-Type': 'audio/mp4' } }));
  // Keep the artwork too, so the offline UI looks the same as the online one (served back by /sw.js).
  if (t.cover_path) {
    try {
      const c = await fetch(`/api/cover/${t.id}`);
      if (c.ok) await (await caches.open('geet-covers-v1')).put(`/api/cover/${t.id}`, c);
    } catch {}
  }
  try {
    const lr = await fetch(`/api/lyrics/${t.id}`);
    if (lr.ok) localStorage.setItem(`lg_lyrics_${t.id}`, await lr.text());
  } catch {}
  idx[t.id] = {
    id: t.id,
    title: t.title,
    artist: t.artist,
    album: t.album,
    duration_s: t.duration_s,
    cover_path: t.cover_path,
    bytes: blob.size,
    savedAt: Date.now(),
  };
  write(idx);
}

export async function removeOffline(id: string) {
  try {
    await (await caches.open(CACHE)).delete(offlineUrl(id));
  } catch {}
  try {
    await (await caches.open('geet-covers-v1')).delete(`/api/cover/${id}`);
  } catch {}
  try {
    localStorage.removeItem(`lg_lyrics_${id}`);
  } catch {}
  const idx = read();
  delete idx[id];
  write(idx);
}

/** Run when the app connects: purge expired saves, drop removed tracks, and reconcile with what the browser still holds. */
export async function syncOffline(cfg: OfflineConfig, force = false) {
  if (!offlineSupported() || !navigator.onLine) return;
  const last = Number(localStorage.getItem(SEEN) || 0);
  if (!force && last && Date.now() - last < 10 * 60_000) return; // reconciled a moment ago: no cache scan, no validate request
  if (last && Date.now() - last > cfg.offlineExpiryDays * 86400_000) {
    for (const id of Object.keys(read())) await removeOffline(id);
  }
  // Browsers may clear storage under pressure: forget index entries whose file is gone.
  const cache = await caches.open(CACHE);
  for (const id of Object.keys(read()))
    if (!(await cache.match(offlineUrl(id)))) {
      const i = read();
      delete i[id];
      write(i);
    }
  const ids = Object.keys(read());
  if (ids.length) {
    try {
      const { removed } = await api<{ removed: string[] }>('/api/offline/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });
      for (const id of removed) await removeOffline(id);
    } catch {}
  }
  localStorage.setItem(SEEN, String(Date.now()));
}
