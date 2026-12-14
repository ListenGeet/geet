import { describe, expect, it, vi } from 'vitest';
import {
  JamSyncEngine,
  clockSample,
  decideDrift,
  medianOffset,
  targetPositionMs,
  type JamPlayerAdapter,
  type SyncTimers,
} from './sync';

describe('decideDrift (web jam-sync.ts thresholds)', () => {
  it('does nothing under 80 ms', () => {
    expect(decideDrift(10_000, 10_079)).toEqual({ kind: 'none' });
    expect(decideDrift(10_000, 9_921)).toEqual({ kind: 'none' });
    expect(decideDrift(10_000, 10_000)).toEqual({ kind: 'none' });
  });
  it('nudges from 80 ms to 300 ms inclusive: faster when behind, slower when ahead', () => {
    expect(decideDrift(10_000, 10_080)).toEqual({ kind: 'nudge', rate: 1.03 });
    expect(decideDrift(10_000, 10_300)).toEqual({ kind: 'nudge', rate: 1.03 });
    expect(decideDrift(10_000, 9_920)).toEqual({ kind: 'nudge', rate: 0.97 });
    expect(decideDrift(10_000, 9_700)).toEqual({ kind: 'nudge', rate: 0.97 });
  });
  it('hard seeks over 300 ms, in both directions', () => {
    expect(decideDrift(10_000, 10_301)).toEqual({ kind: 'seek', targetMs: 10_301 });
    expect(decideDrift(10_000, 9_699)).toEqual({ kind: 'seek', targetMs: 9_699 });
  });
});

describe('clock offset', () => {
  it('sample is serverNow minus the round-trip midpoint', () => {
    expect(clockSample(1000, 1200, 5100)).toBe(4000);
  });
  it('median of 3 is the middle value', () => {
    expect(medianOffset([30, 10, 20])).toBe(20);
  });
  it('picks index floor(n/2) like the web file (even counts take the upper one)', () => {
    expect(medianOffset([10, 20])).toBe(20);
    expect(medianOffset([5])).toBe(5);
  });
  it('is null with no samples', () => {
    expect(medianOffset([])).toBeNull();
  });
});

describe('targetPositionMs', () => {
  const updatedAt = '2026-01-01T00:00:00.000Z';
  const t0 = new Date(updatedAt).getTime();
  it('paused: the stored position', () => {
    expect(targetPositionMs(12_000, false, updatedAt, t0 + 5_000)).toBe(12_000);
  });
  it('playing: position plus elapsed server time', () => {
    expect(targetPositionMs(12_000, true, updatedAt, t0 + 5_000)).toBe(17_000);
  });
  it('never goes backwards when the clock is a little behind', () => {
    expect(targetPositionMs(12_000, true, updatedAt, t0 - 400)).toBe(12_000);
  });
  it('bad timestamp falls back to the stored position', () => {
    expect(targetPositionMs(12_000, true, 'nope', t0)).toBe(12_000);
  });
});

function harness(
  over: Partial<{ position: number; localPlaying: boolean; serverTimes: number[] }> = {},
) {
  let now = 1_000_000;
  const intervals = new Map<number, { fn: () => void; ms: number }>();
  const timeouts = new Map<number, { fn: () => void; at: number }>();
  let id = 0;
  const timers: SyncTimers = {
    now: () => now,
    setInterval: (fn, ms) => (intervals.set(++id, { fn, ms }), id),
    clearInterval: (h) => void intervals.delete(h as number),
    setTimeout: (fn, ms) => (timeouts.set(++id, { fn, at: now + ms }), id),
    clearTimeout: (h) => void timeouts.delete(h as number),
  };
  const calls = { rate: [] as number[], seek: [] as number[] };
  const player: JamPlayerAdapter = {
    getPositionMs: () => over.position ?? 10_000,
    isPlayingLocally: () => over.localPlaying ?? true,
    setRate: (r) => void calls.rate.push(r),
    seekToMs: (ms) => void calls.seek.push(ms),
  };
  const queue = [...(over.serverTimes ?? [])];
  const fetchTime = vi.fn(async () => {
    now += 100; // a 100 ms round trip
    return queue.shift() ?? now;
  });
  const engine = new JamSyncEngine(fetchTime, player, timers);
  const advance = (ms: number) => {
    now += ms;
    for (const [k, t] of [...timeouts]) {
      if (t.at > now) continue;
      timeouts.delete(k);
      t.fn();
    }
  };
  return {
    engine,
    calls,
    intervals,
    timeouts,
    fetchTime,
    advance,
    setNow: (n: number) => (now = n),
  };
}

describe('JamSyncEngine', () => {
  it('takes 3 clock samples and uses the median', async () => {
    // t0 = 1_000_000, then now advances 100 per call, so midpoints are 1_000_050, 1_000_150, 1_000_250
    const h = harness({ serverTimes: [1_000_050 + 500, 1_000_150 + 900, 1_000_250 + 700] });
    const offset = await h.engine.syncClockOffset();
    expect(h.fetchTime).toHaveBeenCalledTimes(3);
    expect(offset).toBe(700);
    expect(h.engine.offsetMs).toBe(700);
  });

  it('keeps the old offset when every sample fails', async () => {
    const h = harness({ serverTimes: [1_000_050 + 500, 1_000_150 + 500, 1_000_250 + 500] });
    await h.engine.syncClockOffset();
    h.fetchTime.mockRejectedValue(new Error('offline'));
    expect(await h.engine.syncClockOffset()).toBe(500);
  });

  it('start() schedules a re-sync every 5 minutes; stop() clears every timer', async () => {
    const h = harness();
    await h.engine.start();
    expect([...h.intervals.values()].map((i) => i.ms)).toEqual([5 * 60 * 1000]);
    h.engine.startDriftCorrection(
      () => 0,
      () => true,
    );
    expect([...h.intervals.values()].map((i) => i.ms).sort((a, b) => a - b)).toEqual([
      5000, 300000,
    ]);
    h.engine.stop();
    expect(h.intervals.size).toBe(0);
  });

  it('hard seeks when more than 300 ms off, and clears the rate', () => {
    const h = harness({ position: 10_000 });
    const action = h.engine.checkDrift(
      () => 10_500,
      () => true,
    );
    expect(action).toEqual({ kind: 'seek', targetMs: 10_500 });
    expect(h.calls.seek).toEqual([10_500]);
    expect(h.calls.rate).toEqual([1]);
  });

  it('nudges the rate for 3 s and then returns it to 1', () => {
    const h = harness({ position: 10_000 });
    h.engine.checkDrift(
      () => 10_150,
      () => true,
    );
    expect(h.calls.rate).toEqual([1.03]);
    h.advance(2_999);
    expect(h.calls.rate).toEqual([1.03]);
    h.advance(1);
    expect(h.calls.rate).toEqual([1.03, 1]);
  });

  it('a new nudge replaces the pending one instead of stacking timers', () => {
    const h = harness({ position: 10_000 });
    h.engine.checkDrift(
      () => 10_150,
      () => true,
    );
    h.engine.checkDrift(
      () => 9_850,
      () => true,
    );
    expect(h.timeouts.size).toBe(1);
    expect(h.calls.rate).toEqual([1.03, 0.97]);
  });

  it('does nothing when the room is paused or this device is not playing', () => {
    const paused = harness({ position: 10_000 });
    expect(
      paused.engine.checkDrift(
        () => 20_000,
        () => false,
      ),
    ).toEqual({ kind: 'none' });
    const idle = harness({ position: 10_000, localPlaying: false });
    expect(
      idle.engine.checkDrift(
        () => 20_000,
        () => true,
      ),
    ).toEqual({ kind: 'none' });
    expect(paused.calls.seek).toEqual([]);
    expect(idle.calls.seek).toEqual([]);
  });

  it('stop() during a nudge resets the rate to 1', () => {
    const h = harness({ position: 10_000 });
    h.engine.checkDrift(
      () => 10_150,
      () => true,
    );
    h.engine.stop();
    expect(h.calls.rate).toEqual([1.03, 1]);
    expect(h.timeouts.size).toBe(0);
  });

  it('computeTargetPositionMs uses the calibrated server clock', async () => {
    const h = harness({ serverTimes: [1_000_050 + 2000, 1_000_150 + 2000, 1_000_250 + 2000] });
    await h.engine.syncClockOffset();
    h.setNow(1_010_000);
    // server now = 1_012_000; the row was written at 1_007_000 server time
    const updatedAt = new Date(1_007_000).toISOString();
    expect(h.engine.computeTargetPositionMs(30_000, true, updatedAt)).toBe(35_000);
  });
});
