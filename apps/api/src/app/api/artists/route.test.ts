import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  publicArtistCards: vi.fn(),
  limited: vi.fn(),
}));

vi.mock('@/lib/catalogue', () => ({ publicArtistCards: mocks.publicArtistCards }));
vi.mock('@/lib/route', () => ({
  limited: mocks.limited,
  serverError: () => Response.json({ error: 'server error' }, { status: 500 }),
}));

import { GET } from './route';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.limited.mockResolvedValue(null);
  mocks.publicArtistCards.mockResolvedValue([{ id: 'a1b2c3d4e5f6', name: 'Artist' }]);
});

describe('GET /api/artists', () => {
  it('returns the public artist hub list with a bounded limit', async () => {
    const response = await GET(new Request('https://api.example.test/api/artists?limit=500'));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      items: [{ id: 'a1b2c3d4e5f6', name: 'Artist' }],
    });
    expect(mocks.publicArtistCards).toHaveBeenCalledWith(100);
  });
});
