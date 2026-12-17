import { describe, expect, it } from 'vitest';
import { loadHistory } from './history';

const good = { version: 1, updatedAt: '2026-12-17T00:00:00Z', days: {} };
const json =
  (value: unknown, status = 200) =>
  async () =>
    new Response(JSON.stringify(value), { status });

describe('loadHistory', () => {
  it('returns a valid history', async () => {
    expect(await loadHistory(json(good) as typeof fetch, 'https://x.test/h.json')).toEqual(good);
  });
  it.each([
    ['a 404', json(good, 404)],
    ['a 500', json(good, 500)],
    ['a wrong shape', json({ hello: 'world' })],
    [
      'a network error',
      async () => {
        throw new Error('offline');
      },
    ],
    ['invalid JSON', async () => new Response('not json')],
  ])('returns null for %s', async (_name, fetcher) => {
    expect(await loadHistory(fetcher as typeof fetch, 'https://x.test/h.json')).toBeNull();
  });
});
