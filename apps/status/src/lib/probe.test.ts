import { describe, expect, it } from 'vitest';
import { probeAll, probeTarget } from './probe';
import type { Target } from './types';

const base: Target = {
  id: 'web',
  name: 'Website',
  description: 'test',
  url: 'https://example.test/',
  expectStatus: 200,
  degradedMs: 1000,
};

/** A clock that advances by the given steps on every call. */
function clock(...steps: number[]) {
  let time = 1_700_000_000_000;
  let index = 0;
  return () => {
    const value = time;
    time += steps[Math.min(index, steps.length - 1)] ?? 0;
    index += 1;
    return value;
  };
}

const reply =
  (body: BodyInit | null, status = 200) =>
  async () =>
    new Response(body, { status });

describe('probeTarget', () => {
  it('reports operational for a fast expected answer', async () => {
    const result = await probeTarget(base, { fetcher: reply('ok'), now: clock(0, 120) });
    expect(result.status).toBe('operational');
    expect(result.httpStatus).toBe(200);
    expect(result.reason).toBeUndefined();
  });

  it('reports degraded when the answer is slower than the limit', async () => {
    const result = await probeTarget(base, { fetcher: reply('ok'), now: clock(0, 2500) });
    expect(result.status).toBe('degraded');
    expect(result.reason).toMatch(/Slow/);
  });

  it.each([301, 400, 401, 403, 404, 429, 500, 502, 503, 504])(
    'reports down for HTTP %i',
    async (code) => {
      const result = await probeTarget(base, { fetcher: reply('x', code), now: clock(0, 10) });
      expect(result.status).toBe('down');
      expect(result.httpStatus).toBe(code);
      expect(result.reason).toBe(`Answered with HTTP ${code}`);
    },
  );

  it('accepts a different expected status', async () => {
    const target = { ...base, expectStatus: 204 };
    const result = await probeTarget(target, { fetcher: reply(null, 204), now: clock(0, 5) });
    expect(result.status).toBe('operational');
  });

  it('reports down with a plain reason when the connection fails', async () => {
    const fetcher = async () => {
      throw new TypeError('fetch failed');
    };
    const result = await probeTarget(base, { fetcher });
    expect(result).toMatchObject({ status: 'down', latencyMs: null, httpStatus: null });
    expect(result.reason).toBe('Could not connect');
  });

  it('reports down when the request is aborted by the timeout', async () => {
    const fetcher = (_url: string | URL | Request, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const error = new Error('aborted');
          error.name = 'AbortError';
          reject(error);
        });
      });
    const result = await probeTarget(base, { fetcher: fetcher as typeof fetch, timeoutMs: 20 });
    expect(result.status).toBe('down');
    expect(result.reason).toBe('No answer within 0 s');
  });

  it('sends a recognisable user agent and does not cache', async () => {
    let seen: RequestInit | undefined;
    const fetcher = async (_url: string | URL | Request, init?: RequestInit) => {
      seen = init;
      return new Response('ok');
    };
    await probeTarget(base, { fetcher: fetcher as typeof fetch });
    expect(seen?.cache).toBe('no-store');
    expect((seen?.headers as Record<string, string>)['user-agent'] ?? '').toMatch(/^GeetStatus\//);
  });

  describe('json targets', () => {
    const json = { ...base, json: true };
    it('is operational when the body says ok', async () => {
      const result = await probeTarget(json, {
        fetcher: reply(JSON.stringify({ ok: true, db: 'up' })),
        now: clock(0, 50),
      });
      expect(result.status).toBe('operational');
    });

    it.each([
      ['ok false', { ok: false, db: 'down' }],
      ['ok missing', { db: 'up' }],
      ['ok is a string', { ok: 'true' }],
      ['null body', null],
      ['array body', [true]],
    ])('is down when %s', async (_name, body) => {
      const result = await probeTarget(json, {
        fetcher: reply(JSON.stringify(body)),
        now: clock(0, 5),
      });
      expect(result.status).toBe('down');
      expect(result.reason).toBe('Health check reported a problem');
    });

    it('is down when the body is not JSON', async () => {
      const result = await probeTarget(json, { fetcher: reply('<html>'), now: clock(0, 5) });
      expect(result.status).toBe('down');
      expect(result.reason).toBe('Answered with an unreadable body');
    });

    it('is down on 503 even if the body says ok', async () => {
      const result = await probeTarget(json, {
        fetcher: reply(JSON.stringify({ ok: true }), 503),
        now: clock(0, 5),
      });
      expect(result.status).toBe('down');
    });
  });

  it('stamps the check time as an ISO date', async () => {
    const result = await probeTarget(base, { fetcher: reply('ok'), now: clock(0, 5) });
    expect(new Date(result.checkedAt).toISOString()).toBe(result.checkedAt);
  });
});

describe('probeAll', () => {
  const targets: Target[] = [
    base,
    { ...base, id: 'api', url: 'https://example.test/api' },
    { ...base, id: 'cdn', url: 'https://example.test/cdn' },
  ];

  it('returns one result per target in order', async () => {
    const results = await probeAll(targets, { fetcher: reply('ok'), now: clock(0, 10) });
    expect(results.map((item) => item.id)).toEqual(['web', 'api', 'cdn']);
  });

  it('retries a failed check once and keeps the second answer', async () => {
    const calls = new Map<string, number>();
    const fetcher = async (url: string | URL | Request) => {
      const key = String(url);
      const count = (calls.get(key) ?? 0) + 1;
      calls.set(key, count);
      return key.endsWith('/api') && count === 1
        ? new Response('x', { status: 500 })
        : new Response('ok');
    };
    const results = await probeAll(targets, {
      fetcher: fetcher as typeof fetch,
      now: clock(0, 10),
    });
    expect(results.every((item) => item.status === 'operational')).toBe(true);
    expect(calls.get('https://example.test/api')).toBe(2);
    expect(calls.get('https://example.test/cdn')).toBe(1);
  });

  it('stays down when the retry also fails', async () => {
    const results = await probeAll([base], { fetcher: reply('x', 500), now: clock(0, 10) });
    expect(results[0]?.status).toBe('down');
  });

  it('does not retry degraded results', async () => {
    let calls = 0;
    const fetcher = async () => {
      calls += 1;
      return new Response('ok');
    };
    const results = await probeAll([base], {
      fetcher: fetcher as typeof fetch,
      now: clock(0, 5000),
    });
    expect(results[0]?.status).toBe('degraded');
    expect(calls).toBe(1);
  });
});
