import { beforeEach, describe, expect, it, vi } from 'vitest';

type QueryResult = {
  data: Record<string, unknown>[];
  count?: number;
  error: null;
};

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  limited: vi.fn(),
  rows: {} as Record<string, Record<string, unknown>[]>,
}));

vi.mock('@/lib/db', () => ({ db: () => ({ from: mocks.from }) }));
vi.mock('@/lib/route', () => ({
  limited: mocks.limited,
  serverError: () => Response.json({ error: 'server error' }, { status: 500 }),
}));

import { GET } from './route';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.limited.mockResolvedValue(null);
  mocks.rows = {
    tracks: [
      {
        id: '00000000-0000-4000-8000-000000000001',
        public_id: '123456abcdef',
        title: 'Morning Loop',
        artist_key: 'geet tone lab',
        artist_keys: ['geet tone lab'],
        album_id: 'f6e5d4c3b2a1',
        created_at: '2026-01-02T03:04:05.000Z',
      },
    ],
    artists: [{ id: 'a1b2c3d4e5f6', key: 'geet tone lab', name: 'Geet Tone Lab' }],
    albums: [{ id: 'f6e5d4c3b2a1', title: 'First Release', artist_id: 'a1b2c3d4e5f6' }],
    playlists: [],
  };
  mocks.from.mockImplementation((table: string) => {
    const query = {
      select: () => query,
      eq: () => query,
      order: () => query,
      range: () => query,
      in: () => query,
      limit: () => query,
      then<TResult1 = QueryResult, TResult2 = never>(
        onfulfilled?: ((value: QueryResult) => TResult1 | PromiseLike<TResult1>) | null,
        onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
      ) {
        return Promise.resolve({
          data: mocks.rows[table] ?? [],
          ...(table === 'tracks' ? { count: 1 } : {}),
          error: null,
        }).then(onfulfilled, onrejected);
      },
    };
    return query;
  });
});

describe('GET /api/seo/catalog', () => {
  it('returns short-ID canonical slugs for public songs, artists, and albums', async () => {
    const response = await GET(new Request('https://api.example.test/api/seo/catalog?page=0'));

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      count: 1,
      tracks: [{ id: '123456abcdef', slug: 'morning-loop-123456abcdef' }],
      artists: [{ id: 'a1b2c3d4e5f6', slug: 'geet-tone-lab-a1b2c3d4e5f6' }],
      albums: [
        {
          id: 'f6e5d4c3b2a1',
          slug: 'first-release-f6e5d4c3b2a1',
          album: 'First Release',
          artist: 'Geet Tone Lab',
        },
      ],
      playlists: [],
    });
  });
});
