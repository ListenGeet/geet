import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearPrivateQueries,
  clearQueries,
  fetchQuery,
  invalidate,
  peekQuery,
  pruneQueries,
  setQueryData,
} from '../src/lib/query';

const tick = () => new Promise((r) => setTimeout(r, 5));

test('concurrent callers share one request', async () => {
  clearQueries();
  let calls = 0;
  const load = async () => {
    calls++;
    await tick();
    return 'x';
  };
  const out = await Promise.all([fetchQuery('k1', load), fetchQuery('k1', load), fetchQuery('k1', load)]);
  assert.deepEqual(out, ['x', 'x', 'x']);
  assert.equal(calls, 1);
});

test('a fresh entry is served without a request; stale or forced entries reload', async () => {
  clearQueries();
  let calls = 0;
  const load = async () => ++calls;
  await fetchQuery('k2', load, { staleMs: 60_000 });
  await fetchQuery('k2', load, { staleMs: 60_000 });
  assert.equal(calls, 1);
  await fetchQuery('k2', load, { staleMs: 60_000, force: true });
  assert.equal(calls, 2);
  invalidate('k2', { refetch: false });
  await fetchQuery('k2', load, { staleMs: 60_000 });
  assert.equal(calls, 3);
});

test('failures are not cached and do not poison later calls', async () => {
  clearQueries();
  await assert.rejects(
    fetchQuery('k3', async () => {
      throw new Error('boom');
    }),
  );
  assert.equal(peekQuery('k3'), undefined);
  assert.equal(await fetchQuery('k3', async () => 'ok'), 'ok');
});

test('setQueryData updates optimistically and a later fresh read sees it', async () => {
  clearQueries();
  await fetchQuery('list:u1', async () => [1, 2], { staleMs: 60_000 });
  setQueryData<number[]>('list:u1', (old) => [0, ...(old ?? [])]);
  assert.deepEqual(await fetchQuery('list:u1', async () => [9], { staleMs: 60_000 }), [0, 1, 2]);
});

test('invalidate by prefix only touches matching keys', async () => {
  clearQueries();
  let a = 0,
    b = 0;
  await fetchQuery('favs:u1', async () => ++a, { staleMs: 60_000 });
  await fetchQuery('cat:newest', async () => ++b, { staleMs: 60_000 });
  invalidate('favs:', { refetch: false });
  await fetchQuery('favs:u1', async () => ++a, { staleMs: 60_000 });
  await fetchQuery('cat:newest', async () => ++b, { staleMs: 60_000 });
  assert.equal(a, 2);
  assert.equal(b, 1);
});

test('pruneQueries keeps the newest entries per prefix', async () => {
  clearQueries();
  for (let i = 0; i < 6; i++) await fetchQuery(`search:${i}`, async () => i);
  pruneQueries('search:', 3);
  assert.equal(peekQuery('search:0'), undefined);
  assert.equal(peekQuery('search:5'), 5);
});

test('clearQueries forgets every entry', async () => {
  await fetchQuery('favs:u9', async () => 'secret');
  clearQueries();
  assert.equal(peekQuery('favs:u9'), undefined);
});

test('sign-out cleanup clears private entries but keeps public catalog data', async () => {
  await fetchQuery('favs:u9', async () => 'secret');
  await fetchQuery('cat:newest', async () => ['public song']);
  clearPrivateQueries();
  assert.equal(peekQuery('favs:u9'), undefined);
  assert.deepEqual(peekQuery('cat:newest'), ['public song']);
});
