import { describe, expect, it } from 'vitest';
import {
  filledBars,
  formatBytes,
  isNoSpaceError,
  isSuccessfulHttpStatus,
  nextToStart,
  removeItem,
  sortByKey,
  toTrack,
  upsertItem,
  type OfflineItem,
} from './model';
import { groupByDay } from '@/lib/history';
import { cleanPlaylistName, moveItem } from '@/lib/playlist';
import {
  isFinal,
  limitField,
  statusLabel,
  titleFromFilename,
  validateUpload,
} from '@/upload/logic';

const item = (id: string, over: Partial<OfflineItem> = {}): OfflineItem => ({
  id,
  title: id,
  artist: 'A',
  album: null,
  language: 'pa',
  durationMs: 1000,
  waveform: [1, 2],
  audioUri: `file:///a/${id}.m4a`,
  coverUri: null,
  bytes: 10,
  savedAt: '2026-12-01T00:00:00Z',
  ...over,
});

describe('offline index', () => {
  it('upserts to the front and removes by id', () => {
    let list = [item('a'), item('b')];
    list = upsertItem(list, item('b', { title: 'B2' }));
    expect(list.map((i) => i.id)).toEqual(['b', 'a']);
    expect(list[0]!.title).toBe('B2');
    expect(removeItem(list, 'a').map((i) => i.id)).toEqual(['b']);
  });
  it('builds a playable track from a saved item', () => {
    const t = toTrack(item('x', { coverUri: 'file:///c/x.jpg' }));
    expect(t).toMatchObject({ id: 'x', coverUrl: 'file:///c/x.jpg', downloaded: true });
    expect(toTrack(item('y')).coverUrl).toBeUndefined();
  });
  it('formats sizes and meter bars', () => {
    expect(formatBytes(412 * 1024 * 1024)).toBe('412 MB');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(1.5 * 1024 ** 3)).toBe('1.5 GB');
    expect(filledBars(0, 100)).toBe(0);
    expect(filledBars(1, 1000)).toBe(1);
    expect(filledBars(50, 100)).toBe(10);
    expect(filledBars(500, 100)).toBe(20);
  });
  it('sorts by name only when asked', () => {
    const xs = ['b', 'a', 'c'];
    expect(sortByKey(xs, 'recent', (x) => x)).toEqual(['b', 'a', 'c']);
    expect(sortByKey(xs, 'name', (x) => x)).toEqual(['a', 'b', 'c']);
  });
  it('recognises out-of-space errors', () => {
    expect(isNoSpaceError(new Error('write failed: ENOSPC (No space left on device)'))).toBe(true);
    expect(isNoSpaceError(new Error('timeout'))).toBe(false);
  });
  it('only accepts successful HTTP download statuses', () => {
    expect(isSuccessfulHttpStatus(200)).toBe(true);
    expect(isSuccessfulHttpStatus(206)).toBe(true);
    expect(isSuccessfulHttpStatus(302)).toBe(false);
    expect(isSuccessfulHttpStatus(404)).toBe(false);
  });
  it('starts at most `limit` downloads at once', () => {
    expect(nextToStart(['a', 'b', 'c'], 1, 2)).toEqual(['a']);
    expect(nextToStart(['a', 'b', 'c'], 0, 2)).toEqual(['a', 'b']);
    expect(nextToStart(['a'], 2, 2)).toEqual([]);
  });
});

describe('history grouping', () => {
  const now = new Date(2026, 11, 10, 15, 0);
  const at = (d: number, h: number) => new Date(2026, 11, d, h).toISOString();
  it('groups Today, Yesterday and dated days in order', () => {
    const groups = groupByDay(
      [
        { played_at: at(10, 9) },
        { played_at: at(10, 8) },
        { played_at: at(9, 20) },
        { played_at: at(1, 12) },
      ],
      now,
    );
    expect(groups.map((g) => g.label)).toEqual(['Today', 'Yesterday', '1 December 2026']);
    expect(groups[0]!.items).toHaveLength(2);
  });
});

describe('playlists', () => {
  it('moves items without mutating', () => {
    const a = ['a', 'b', 'c', 'd'];
    expect(moveItem(a, 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveItem(a, 3, 0)).toEqual(['d', 'a', 'b', 'c']);
    expect(a).toEqual(['a', 'b', 'c', 'd']);
    expect(moveItem(a, 9, 0)).toBe(a);
  });
  it('validates names like the API', () => {
    expect(cleanPlaylistName('  Road trip ')).toBe('Road trip');
    expect(cleanPlaylistName('   ')).toBeNull();
    expect(cleanPlaylistName('x'.repeat(101))).toBeNull();
    expect(cleanPlaylistName('x'.repeat(100))).not.toBeNull();
  });
});

describe('upload logic', () => {
  it('cleans titles from file names', () => {
    expect(titleFromFilename('01 - Lover.mp3')).toBe('Lover');
    expect(titleFromFilename('Sunny_Day_03.m4a')).toBe('Sunny Day');
    expect(titleFromFilename('(07) Hawa.flac')).toBe('Hawa');
    expect(limitField('x'.repeat(200))).toHaveLength(120);
  });
  it('validates size and details', () => {
    const d = { title: 'T', artist: 'A', album: '' };
    expect(validateUpload(1000, d)).toBe('ok');
    expect(validateUpload(51 * 1024 * 1024, d)).toBe('too_big');
    expect(validateUpload(1000, { ...d, artist: ' ' })).toBe('details');
  });
  it('labels statuses in plain words', () => {
    expect(statusLabel('queued')).toBe('Waiting to process');
    expect(isFinal('ready') && isFinal('failed') && !isFinal('queued')).toBe(true);
  });
});
