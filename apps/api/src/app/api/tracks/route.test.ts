import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  latestTracks: vi.fn(),
  popularTracks: vi.fn(),
  randomTracks: vi.fn(),
  limited: vi.fn(),
}));

vi.mock('@/lib/catalogue', () => ({
  latestTracks: mocks.latestTracks,
  popularTracks: mocks.popularTracks,
  randomTracks: mocks.randomTracks,
}));
vi.mock('@/lib/route', () => ({
  limited: mocks.limited,
  serverError: () => Response.json({ error: 'server error' }, { status: 500 }),
}));

import { GET } from './route';

const request = (query: string) => new Request(`https://api.example.test/api/tracks?${query}`);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.limited.mockResolvedValue(null);
  mocks.randomTracks.mockResolvedValue([{ id: 'random-track' }]);
});

describe('GET /api/tracks', () => {
  it('returns uncached random tracks with the selected language and bounded limit', async () => {
    const response = await GET(request('sort=random&limit=200&language=pa'));

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ items: [{ id: 'random-track' }], next: null });
    expect(mocks.randomTracks).toHaveBeenCalledWith(100, 'pa');
    expect(mocks.latestTracks).not.toHaveBeenCalled();
    expect(mocks.popularTracks).not.toHaveBeenCalled();
  });

  it('keeps the existing popular sort behavior', async () => {
    await GET(request('sort=popular&limit=7&language=hi'));

    expect(mocks.popularTracks).toHaveBeenCalledWith(7, 'hi');
    expect(mocks.randomTracks).not.toHaveBeenCalled();
  });
});
