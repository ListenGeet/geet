import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  albumCards: vi.fn(),
  limited: vi.fn(),
}));

vi.mock('@/lib/catalogue', () => ({ albumCards: mocks.albumCards }));
vi.mock('@/lib/route', () => ({
  limited: mocks.limited,
  serverError: () => Response.json({ error: 'server error' }, { status: 500 }),
}));

import { GET } from './route';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.limited.mockResolvedValue(null);
  mocks.albumCards.mockResolvedValue([{ id: 'a1b2c3d4e5f6', title: 'Release' }]);
});

describe('GET /api/albums', () => {
  it('returns the public album hub list with a bounded limit', async () => {
    const response = await GET(new Request('https://api.example.test/api/albums?limit=500'));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      items: [{ id: 'a1b2c3d4e5f6', title: 'Release' }],
    });
    expect(mocks.albumCards).toHaveBeenCalledWith(100);
  });
});
