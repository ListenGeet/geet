import { describe, expect, it } from 'vitest';
import type { JamSnapshot } from '@/shared/social';
import {
  applyJamRow,
  cleanCodeInput,
  canControl,
  needsLocalLoad,
  needsQueueStart,
  stateBody,
  transportDecision,
  type JamRow,
} from './state';

const jam = (over: Partial<JamSnapshot> = {}): JamSnapshot => ({
  id: 'j1',
  code: 'ABC234',
  hostId: 'host',
  controls: 'host',
  trackId: 't1',
  positionMs: 1000,
  isPlaying: true,
  version: 4,
  updatedAt: '2026-01-01T00:00:00.000Z',
  endedAt: null,
  members: [],
  queue: [],
  currentTrack: {
    id: 't1',
    title: 'One',
    artist: 'A',
    artists: [],
    credits: [],
    hasLyrics: false,
    durationMs: 1,
    waveform: [],
    coverUrl: '',
  },
  serverNow: 0,
  ...over,
});
const row = (over: Partial<JamRow> = {}): JamRow => ({
  host_id: 'host',
  controls: 'host',
  track_id: 't1',
  position_ms: 5000,
  is_playing: false,
  version: 5,
  updated_at: '2026-01-01T00:00:10.000Z',
  ...over,
});

describe('control rules', () => {
  it('host controls by default; members only when the room is set to everyone', () => {
    expect(canControl(jam(), 'host')).toBe(true);
    expect(canControl(jam(), 'guest')).toBe(false);
    expect(canControl(jam({ controls: 'everyone' }), 'guest')).toBe(true);
    expect(canControl(jam(), null)).toBe(false);
  });
  it('transport is blocked for members in host mode', () => {
    expect(transportDecision(jam(), 'guest')).toBe('blocked');
    expect(transportDecision(jam(), 'host')).toBe('apply');
  });
});

describe('applyJamRow', () => {
  it('maps the snake_case row onto the snapshot', () => {
    const next = applyJamRow(jam(), row()) as JamSnapshot;
    expect(next.positionMs).toBe(5000);
    expect(next.isPlaying).toBe(false);
    expect(next.version).toBe(5);
    expect(next.updatedAt).toBe('2026-01-01T00:00:10.000Z');
    expect(next.currentTrack?.id).toBe('t1');
  });
  it('drops the cached track card when the song changed', () => {
    const next = applyJamRow(jam(), row({ track_id: 't2' })) as JamSnapshot;
    expect(next.trackId).toBe('t2');
    expect(next.currentTrack).toBeNull();
  });
  it('reports an ended jam', () => {
    expect(applyJamRow(jam(), row({ ended_at: '2026-01-01T01:00:00Z' }))).toBe('ended');
  });
  it('ignores an older version that arrives late', () => {
    const prev = jam({ version: 9 });
    expect(applyJamRow(prev, row({ version: 8 }))).toBe(prev);
  });
  it('host handover and mode change come through', () => {
    const next = applyJamRow(jam(), row({ host_id: 'guest', controls: 'everyone' })) as JamSnapshot;
    expect(next.hostId).toBe('guest');
    expect(next.controls).toBe('everyone');
  });
});

describe('helpers', () => {
  it('needsLocalLoad when the room song differs from the local one', () => {
    expect(needsLocalLoad(jam(), 't1')).toBe(false);
    expect(needsLocalLoad(jam(), 't9')).toBe(true);
    expect(needsLocalLoad(jam({ trackId: null }), 't9')).toBe(false);
  });
  it('needsQueueStart: playing, no current song, something queued', () => {
    const item = { id: 'q1' } as JamSnapshot['queue'][number];
    expect(needsQueueStart(jam({ trackId: null, queue: [item] }))).toBe(true);
    expect(needsQueueStart(jam({ trackId: null, queue: [], isPlaying: true }))).toBe(false);
    expect(needsQueueStart(jam({ queue: [item] }))).toBe(false);
  });
  it('stateBody rounds, clamps and carries the expected version', () => {
    expect(stateBody(jam(), { positionMs: 1234.6, isPlaying: true })).toEqual({
      trackId: 't1',
      positionMs: 1235,
      isPlaying: true,
      expectedVersion: 4,
    });
    expect(stateBody(jam(), { positionMs: -5, isPlaying: false, trackId: 't2' }).positionMs).toBe(
      0,
    );
    expect(stateBody(jam(), { positionMs: 0, isPlaying: false, trackId: 't2' }).trackId).toBe('t2');
  });
});

describe('cleanCodeInput', () => {
  it('uppercases, drops characters outside the code alphabet and caps at 6', () => {
    expect(cleanCodeInput('abc-234')).toBe('ABC234');
    expect(cleanCodeInput('o0l1i')).toBe(''); // look-alikes are never in a code
    expect(cleanCodeInput('abcdefghjk')).toBe('ABCDEF');
  });
});
