import type { Track } from '@/api';

export const isSuccessfulHttpStatus = (status: number): boolean => status >= 200 && status < 300;

/** One saved song. Files live in the app's private storage; the row lives in SQLite. */
export interface OfflineItem {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  language: string | null;
  durationMs: number | null;
  waveform: number[] | null;
  /** `file://` path of the full m4a. */
  audioUri: string;
  /** `file://` path of the cover, or null when none could be saved (cover is optional). */
  coverUri: string | null;
  bytes: number;
  savedAt: string;
}

export interface DownloadFailure {
  message: string;
}

/** A track built from a saved item, so every list and the engine can treat it like any other. */
export function toTrack(item: OfflineItem): Track {
  return {
    id: item.id,
    title: item.title,
    artist: item.artist,
    album: item.album,
    language: item.language,
    durationMs: item.durationMs,
    waveform: item.waveform,
    coverUrl: item.coverUri ?? undefined,
    downloaded: true,
  };
}

export function upsertItem(list: OfflineItem[], item: OfflineItem): OfflineItem[] {
  return [item, ...list.filter((i) => i.id !== item.id)];
}

export const removeItem = (list: OfflineItem[], id: string): OfflineItem[] =>
  list.filter((i) => i.id !== id);

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(0, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${Math.round(bytes / (1024 * 1024))} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

/** The storage meter is a row of 20 bars, filled in proportion to used space (doc 05). */
export function filledBars(used: number, cap: number, bars = 20): number {
  if (cap <= 0 || used <= 0) return 0;
  return Math.max(1, Math.min(bars, Math.round((used / cap) * bars)));
}

/** Free space is the cap when known; otherwise the web app's 250 MB reference. */
export const METER_REFERENCE_BYTES = 250 * 1024 * 1024;

export type SortKey = 'recent' | 'name';
export function sortByKey<T>(items: T[], key: SortKey, name: (t: T) => string): T[] {
  return key === 'name' ? [...items].sort((a, b) => name(a).localeCompare(name(b))) : items;
}

/** True when a thrown message looks like the device is out of space. */
export function isNoSpaceError(err: unknown): boolean {
  const m = String((err as { message?: string } | null)?.message ?? err ?? '').toLowerCase();
  return m.includes('enospc') || m.includes('no space') || m.includes('not enough space');
}

/** Download scheduling: at most `limit` run at once, in the order they were requested. */
export function nextToStart(queued: string[], running: number, limit: number): string[] {
  return queued.slice(0, Math.max(0, limit - running));
}
