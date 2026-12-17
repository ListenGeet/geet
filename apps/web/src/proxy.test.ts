// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

vi.mock('@clerk/nextjs/server', () => ({
  clerkMiddleware: (handler: unknown) => handler,
}));

import { handleSeoRedirects } from './proxy';

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.listengeet.com/');
  vi.stubEnv('VERCEL_ENV', 'production');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function request(url: string, method: 'GET' | 'HEAD' = 'GET') {
  return new NextRequest(url, { method });
}

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('SEO redirects', () => {
  it('redirects an old song URL directly to its slug-ID URL', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse({ track: { title: 'Test Song', publicId: 'abc123def456' } }),
        ),
    );

    const response = await handleSeoRedirects(
      request('https://listengeet.com/t/9f41aada-1234-4567-89ab-000000000001?share=1'),
    );

    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe(
      'https://listengeet.com/song/test-song-abc123def456?share=1',
    );
  });

  it('combines the www and legacy artist redirects into one 301', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse({ id: 'abc123def456', name: 'Diljit Dosanjh', tracks: [] }),
        ),
    );

    const response = await handleSeoRedirects(
      request('https://www.listengeet.com/artist/Diljit%20Dosanjh/?from=share'),
    );

    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe(
      'https://listengeet.com/artist/diljit-dosanjh-abc123def456?from=share',
    );
  });

  it('redirects an old ID-only artist URL directly to its slug-ID URL', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse({ id: 'abc123def456', name: 'Diljit Dosanjh', tracks: [] }),
        ),
    );

    const response = await handleSeoRedirects(
      request('https://listengeet.com/artist/abc123def456'),
    );

    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe(
      'https://listengeet.com/artist/diljit-dosanjh-abc123def456',
    );
  });

  it('redirects legacy album slugs to the album slug-ID URL', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse({ id: 'abc123def456', title: 'Test Album', artist: 'Test Artist' }),
        ),
    );

    const response = await handleSeoRedirects(
      request('https://listengeet.com/album/test-album-test-artist'),
    );

    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe(
      'https://listengeet.com/album/test-album-abc123def456',
    );
  });

  it.each([
    'https://listengeet.com/song/test-song-abc123def456',
    'https://listengeet.com/artist/test-artist-abc123def456',
    'https://listengeet.com/album/test-album-abc123def456',
  ])('does not perform an API lookup for canonical URL %s', async (url) => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);

    const response = await handleSeoRedirects(request(url));

    expect(response.status).toBe(200);
    expect(response.headers.get('Location')).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('normalizes www canonical URLs without an API lookup', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);

    const response = await handleSeoRedirects(
      request('https://www.listengeet.com/song/test-song-abc123def456?from=share'),
    );

    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe(
      'https://listengeet.com/song/test-song-abc123def456?from=share',
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it('preserves the gone response for removed songs', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 410 })));

    const response = await handleSeoRedirects(
      request('https://listengeet.com/t/9f41aada-1234-4567-89ab-000000000001'),
    );

    expect(response.status).toBe(410);
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
  });
});
