import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  relatedTracks: vi.fn(),
  limited: vi.fn(),
}));

vi.mock('@/lib/catalogue', () => ({ relatedTracks: mocks.relatedTracks }));
vi.mock('@/lib/route', () => ({
  limited: mocks.limited,
  serverError: () => Response.json({ error: 'server error' }, { status: 500 }),
}));

import { GET } from './route';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.limited.mockResolvedValue(null);
  mocks.relatedTracks.mockResolvedValue([{ id: 'related-track' }]);
});

describe('GET /api/tracks/{id}/related', () => {
  it('returns related tracks for a song slug', async () => {
    const response = await GET(
      new Request('https://api.example.test/api/tracks/song-a1b2c3d4e5f6/related'),
      { params: Promise.resolve({ id: 'song-a1b2c3d4e5f6' }) },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      items: [{ id: 'related-track' }],
      next: null,
    });
    expect(mocks.relatedTracks).toHaveBeenCalledWith('song-a1b2c3d4e5f6');
  });
});
