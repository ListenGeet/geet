import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, assetUrl, callApi, errorMessage, isNetworkError } from './client';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

afterEach(() => vi.unstubAllGlobals());

describe('callApi', () => {
  it('sends the Clerk token as a Bearer header and returns JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json(200, { ok: true }));
    vi.stubGlobal('fetch', fetchMock);
    const out = await callApi<{ ok: boolean }>('/api/me', { token: async () => 'jwt-1' });
    expect(out).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/me$/);
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer jwt-1');
  });

  it('is a guest call when there is no token', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json(200, {}));
    vi.stubGlobal('fetch', fetchMock);
    await callApi('/api/home', { token: async () => null });
    const init = fetchMock.mock.calls[0]![1] as RequestInit;
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it('serialises a body and sets Content-Type', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json(201, { saved: true }));
    vi.stubGlobal('fetch', fetchMock);
    await callApi('/api/search/history', { method: 'POST', body: { query: 'diljit' } });
    const init = fetchMock.mock.calls[0]![1] as RequestInit;
    expect(init.body).toBe('{"query":"diljit"}');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
  });

  it("maps the API's error envelope to ApiError", async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          json(404, { error: { code: 'not_found', message: 'That song was not found.' } }),
        ),
    );
    const err = await callApi('/api/tracks/x').catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({
      status: 404,
      code: 'not_found',
      message: 'That song was not found.',
    });
  });

  it('falls back to plain words when the body is not JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('boom', { status: 500 })));
    const err = (await callApi('/api/x').catch((e) => e)) as ApiError;
    expect(err.code).toBe('server_error');
    expect(err.message).toBe('Something went wrong. Try again.');
  });

  it('maps a bare 429 to rate_limited with the doc 10 toast copy', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 429 })));
    const err = (await callApi('/api/x').catch((e) => e)) as ApiError;
    expect(err.code).toBe('rate_limited');
    expect(errorMessage(err)).toBe('Slow down a little, then try again.');
  });

  it('maps a network failure to status 0 / network', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Network request failed')));
    const err = (await callApi('/api/x').catch((e) => e)) as ApiError;
    expect(isNetworkError(err)).toBe(true);
    expect(err.message).toBe("Can't reach Geet. Check your connection.");
  });

  it('rethrows aborts untouched', async () => {
    const abort = Object.assign(new Error('aborted'), { name: 'AbortError' });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abort));
    await expect(callApi('/api/x')).rejects.toBe(abort);
  });
});

describe('assetUrl', () => {
  it('prefixes API-relative paths', () => {
    expect(assetUrl('/api/cover/abc')).toMatch(/^https?:\/\/.+\/api\/cover\/abc$/);
  });
  it('keeps absolute URLs', () => {
    expect(assetUrl('https://cdn.example/x.jpg')).toBe('https://cdn.example/x.jpg');
  });
  it('returns null for web-only illustration paths so the duotone fallback is drawn', () => {
    expect(assetUrl('/illustrations/cover-fallback.svg')).toBeNull();
    expect(assetUrl(undefined)).toBeNull();
  });
});

describe('assetUrl file paths', () => {
  it('keeps local file URIs so saved covers show offline', () => {
    expect(assetUrl('file:///data/user/0/app/files/covers/x.jpg')).toBe(
      'file:///data/user/0/app/files/covers/x.jpg',
    );
  });
});

describe('assetUrl CDN fallback cover', () => {
  it('draws the duotone fallback instead of loading the CDN SVG', () => {
    expect(assetUrl('https://cdn.listengeet.com/illustrations/cover-fallback.svg')).toBeNull();
  });
});

describe('assetUrl CDN fallback cover', () => {
  it('draws the duotone fallback instead of loading the CDN SVG', () => {
    expect(assetUrl('https://cdn.listengeet.com/illustrations/cover-fallback.svg')).toBeNull();
  });
});
