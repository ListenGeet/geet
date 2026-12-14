import { describe, expect, it } from 'vitest';
import type { JamSnapshot } from '@/shared/social';
import { everyoneAdvanceDelayMs, planControl, planEnded, type ControlContext } from './control';

const item = (id: string, trackId: string) =>
  ({
    id,
    trackId,
    jamId: 'j',
    position: 0,
    addedBy: null,
    track: { id: trackId, title: id, artist: 'A', durationMs: 1, coverUrl: '' },
  }) as JamSnapshot['queue'][number];
const jam = (over: Partial<JamSnapshot> = {}): JamSnapshot => ({
  id: 'j',
  code: 'ABC234',
  hostId: 'host',
  controls: 'host',
  trackId: 't1',
  positionMs: 0,
  isPlaying: true,
  version: 3,
  updatedAt: '2026-01-01T00:00:00Z',
  endedAt: null,
  members: [],
  queue: [],
  currentTrack: null,
  serverNow: 0,
  ...over,
});
const ctx = (over: Partial<ControlContext> = {}): ControlContext => ({
  myId: 'host',
  localPlaying: true,
  localTrackId: 't1',
  localPositionMs: 4321.4,
  ...over,
});

describe('planControl: toggle', () => {
  it('host pauses a playing room at the local position', () => {
    expect(planControl('toggle', jam(), ctx())).toEqual({
      kind: 'post',
      body: { trackId: 't1', positionMs: 4321, isPlaying: false },
      local: 'pause',
    });
  });
  it('host resumes a paused room', () => {
    expect(planControl('toggle', jam({ isPlaying: false }), ctx({ localPlaying: false }))).toEqual({
      kind: 'post',
      body: { trackId: 't1', positionMs: 4321, isPlaying: true },
      local: 'play',
    });
  });
  it('a member in host mode is blocked', () => {
    expect(planControl('toggle', jam(), ctx({ myId: 'guest' }))).toEqual({ kind: 'blocked' });
  });
  it('a member may still resume locally when the room plays and their device is silent', () => {
    expect(planControl('toggle', jam(), ctx({ myId: 'guest', localPlaying: false }))).toEqual({
      kind: 'resumeLocal',
    });
  });
  it('but a member cannot pause the room', () => {
    expect(planControl('pause', jam(), ctx({ myId: 'guest' }))).toEqual({ kind: 'blocked' });
  });
  it('everyone mode lets a member control', () => {
    expect(planControl('toggle', jam({ controls: 'everyone' }), ctx({ myId: 'guest' })).kind).toBe(
      'post',
    );
  });
  it('play on an already playing room is a no-op; pause on a paused room too', () => {
    expect(planControl('play', jam(), ctx())).toEqual({ kind: 'noop' });
    expect(planControl('pause', jam({ isPlaying: false }), ctx({ localPlaying: false }))).toEqual({
      kind: 'noop',
    });
  });
  it('asks for a song when there is nothing to play', () => {
    expect(
      planControl('toggle', jam({ trackId: null, isPlaying: false }), ctx({ localPlaying: false })),
    ).toEqual({
      kind: 'toast',
      key: 'jam.addSongFirst',
    });
  });
  it('pressing play with no current song but a queue starts the queue', () => {
    const j = jam({ trackId: null, isPlaying: false, queue: [item('q1', 't9')] });
    expect(planControl('toggle', j, ctx({ localPlaying: false }))).toEqual({ kind: 'advance' });
  });
  it('recovers a playing room that lost its song when a song is queued', () => {
    const j = jam({ trackId: null, isPlaying: true, queue: [item('q1', 't9')] });
    expect(planControl('toggle', j, ctx({ localPlaying: true }))).toEqual({ kind: 'advance' });
  });
});

describe('planControl: next, previous, seek', () => {
  it('next needs control and a queued song', () => {
    expect(planControl('next', jam({ queue: [item('q1', 't2')] }), ctx({ myId: 'guest' }))).toEqual(
      { kind: 'blocked' },
    );
    expect(planControl('next', jam(), ctx())).toEqual({ kind: 'noop' });
    expect(planControl('next', jam({ queue: [item('q1', 't2')] }), ctx())).toEqual({
      kind: 'advance',
    });
  });
  it('previous restarts the song and keeps the play state', () => {
    expect(planControl('previous', jam(), ctx())).toEqual({
      kind: 'post',
      body: { trackId: 't1', positionMs: 0, isPlaying: true },
      local: 'seek',
    });
  });
  it('seek posts the new position and keeps the play state', () => {
    expect(planControl('seek', jam({ isPlaying: false }), ctx(), 61_234.6)).toEqual({
      kind: 'post',
      body: { trackId: 't1', positionMs: 61_235, isPlaying: false },
      local: 'seek',
    });
    expect(planControl('seek', jam(), ctx({ myId: 'guest' }), 1000)).toEqual({ kind: 'blocked' });
  });
});

describe('planEnded', () => {
  it('host advances when something is queued, otherwise parks the room paused at the end', () => {
    expect(planEnded(jam({ queue: [item('q1', 't2')] }), 'host', 't1', 200_000)).toEqual({
      kind: 'advance',
    });
    expect(planEnded(jam(), 'host', 't1', 200_000.4)).toEqual({
      kind: 'stop',
      positionMs: 200_000,
    });
  });
  it('a member in host mode does nothing', () => {
    expect(planEnded(jam(), 'guest', 't1', 1)).toEqual({ kind: 'ignore' });
  });
  it('a member in everyone mode waits, then advances only if a song is queued', () => {
    expect(
      planEnded(jam({ controls: 'everyone', queue: [item('q', 't2')] }), 'guest', 't1', 5),
    ).toEqual({
      kind: 'wait',
      thenAdvance: true,
      positionMs: 5,
    });
  });
  it('ignores a song that is not the room song or a room that is not playing', () => {
    expect(planEnded(jam(), 'host', 'other', 1)).toEqual({ kind: 'ignore' });
    expect(planEnded(jam({ isPlaying: false }), 'host', 't1', 1)).toEqual({ kind: 'ignore' });
  });
  it('jitter stays between 1.5 s and 2.5 s', () => {
    expect(everyoneAdvanceDelayMs(() => 0)).toBe(1500);
    expect(everyoneAdvanceDelayMs(() => 0.999)).toBe(2499);
  });
});
