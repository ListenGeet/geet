import { test } from 'node:test';
import assert from 'node:assert/strict';
import { windowHit, pruneWindows, type Slot } from '../src/lib/ratelimit';
import { TtlCache } from '../src/lib/cache';
import { backoffMs } from '../src/lib/jobs';
import { pickOffset, isNewerJam, mergePatches, recentDeviceIds } from '../src/lib/realtime';

// ───────── rate limit window
test('window allows up to max, then blocks with a retry time', () => {
  const m = new Map<string, Slot>();
  for (let i = 1; i <= 3; i++) assert.equal(windowHit(m, 'k', 60, 3, 1000).allowed, true);
  const d = windowHit(m, 'k', 60, 3, 1000 + 10_000);
  assert.equal(d.allowed, false);
  assert.equal(d.remaining, 0);
  assert.equal(d.retryAfterS, 50);
});
test('window resets after windowS and keys are independent', () => {
  const m = new Map<string, Slot>();
  windowHit(m, 'a', 60, 1, 0);
  assert.equal(windowHit(m, 'a', 60, 1, 1).allowed, false);
  assert.equal(windowHit(m, 'b', 60, 1, 1).allowed, true);
  assert.equal(windowHit(m, 'a', 60, 1, 60_000).allowed, true);
});
test('prune drops only expired windows', () => {
  const m = new Map<string, Slot>();
  windowHit(m, 'old', 60, 5, 0);
  windowHit(m, 'new', 60, 5, 59_000);
  pruneWindows(m, 60, 61_000);
  assert.deepEqual([...m.keys()], ['new']);
});

// ───────── cache
test('cache: fresh hit does not reload; expiry does', async () => {
  let t = 0,
    n = 0;
  const c = new TtlCache<number>({ ttlMs: 100, now: () => t });
  const load = async () => ++n;
  assert.equal(await c.get('k', load), 1);
  t = 99;
  assert.equal(await c.get('k', load), 1);
  t = 100;
  assert.equal(await c.get('k', load), 2);
});
test('cache: concurrent misses share one load (no stampede)', async () => {
  let n = 0;
  const c = new TtlCache<number>({ ttlMs: 1000 });
  const load = async () => {
    n++;
    await new Promise((r) => setTimeout(r, 10));
    return 7;
  };
  const r = await Promise.all([c.get('k', load), c.get('k', load), c.get('k', load)]);
  assert.deepEqual(r, [7, 7, 7]);
  assert.equal(n, 1);
});
test('cache: stale value is served while refreshing in the background', async () => {
  let t = 0,
    n = 0;
  const c = new TtlCache<number>({ ttlMs: 100, staleMs: 1000, now: () => t });
  const load = async () => ++n;
  await c.get('k', load);
  t = 500;
  assert.equal(await c.get('k', load), 1); // stale answer immediately
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(await c.get('k', load), 2); // refreshed
});
test('cache: a failed load is not cached and clears the in-flight slot', async () => {
  const c = new TtlCache<number>({ ttlMs: 1000 });
  let n = 0;
  await assert.rejects(
    c.get('k', async () => {
      n++;
      throw new Error('boom');
    }),
  );
  assert.equal(await c.get('k', async () => 5), 5);
  assert.equal(n, 1);
});
test('cache: bounded size evicts the oldest', () => {
  const c = new TtlCache<number>({ ttlMs: 1000, max: 2 });
  c.set('a', 1);
  c.set('b', 2);
  c.set('c', 3);
  assert.equal(c.peek('a'), undefined);
  assert.equal(c.peek('c'), 3);
  assert.equal(c.size, 2);
});

// ───────── job backoff
test('backoff doubles from 30 s and caps at 15 min', () => {
  assert.deepEqual([1, 2, 3, 4].map(backoffMs), [30_000, 60_000, 120_000, 240_000]);
  assert.equal(backoffMs(20), 15 * 60_000);
});

// ───────── realtime helpers
test('clock offset uses the lowest-latency sample', () => {
  assert.equal(
    pickOffset([
      { rttMs: 400, offsetMs: 90 },
      { rttMs: 40, offsetMs: 12 },
      { rttMs: 200, offsetMs: 50 },
    ]),
    12,
  );
  assert.equal(pickOffset([]), 0);
});
test('stale or duplicate jam broadcasts are ignored, newer ones applied', () => {
  const j = (rev: number) => ({ rev, updated_at: '2026-01-01T00:00:00Z' });
  assert.equal(isNewerJam(null, j(1)), true);
  assert.equal(isNewerJam(j(5), j(4)), false);
  assert.equal(isNewerJam(j(5), j(5)), false);
  assert.equal(isNewerJam(j(5), j(6)), true);
});
test('without rev it falls back to the server timestamp', () => {
  assert.equal(
    isNewerJam({ updated_at: '2026-01-01T00:00:01Z' }, { updated_at: '2026-01-01T00:00:00Z' }),
    false,
  );
  assert.equal(
    isNewerJam({ updated_at: '2026-01-01T00:00:00Z' }, { updated_at: '2026-01-01T00:00:01Z' }),
    true,
  );
});
test('merged jam patches: later values win, other fields kept', () => {
  assert.deepEqual(mergePatches({ is_playing: true, position_ms: 100 }, { position_ms: 900 }), {
    is_playing: true,
    position_ms: 900,
  });
});
test('devices count as online only with a recent heartbeat', () => {
  const now = Date.parse('2026-01-01T00:10:00Z');
  const ids = recentDeviceIds(
    [
      { id: 'a', last_seen: '2026-01-01T00:08:00Z' },
      { id: 'b', last_seen: '2026-01-01T00:02:00Z' },
    ],
    now,
  );
  assert.deepEqual([...ids], ['a']);
});
