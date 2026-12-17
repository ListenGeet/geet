import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  resolveArtist: vi.fn(),
  albumCards: vi.fn(),
  limited: vi.fn(),
}));

vi.mock('@/lib/catalogue', () => ({
  resolveArtist: mocks.resolveArtist,
  albumCards: mocks.albumCards,
}));
vi.mock('@/lib/route', () => ({
  limited: mocks.limited,
  serverError: () => Response.json({ error: 'server error' }, { status: 500 }),
}));

import { GET } from './route';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.limited.mockResolvedValue(null);
  mocks.resolveArtist.mockResolvedValue({ id: 'a1b2c3d4e5f6', name: 'Artist' });
  mocks.albumCards.mockResolvedValue([{ id: 'f6e5d4c3b2a1', title: 'Release' }]);
});

describe('GET /api/artists/{key}/albums', () => {
  it('resolves an artist slug and returns only their albums', async () => {
    const response = await GET(
      new Request('https://api.example.test/api/artists/artist-a1b2c3d4e5f6/albums'),
      { params: Promise.resolve({ key: 'artist-a1b2c3d4e5f6' }) },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      artist: { id: 'a1b2c3d4e5f6', name: 'Artist' },
      items: [{ id: 'f6e5d4c3b2a1', title: 'Release' }],
    });
    expect(mocks.resolveArtist).toHaveBeenCalledWith('artist-a1b2c3d4e5f6');
    expect(mocks.albumCards).toHaveBeenCalledWith(100, 'a1b2c3d4e5f6');
  });
});
