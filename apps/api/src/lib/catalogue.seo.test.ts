import { beforeEach, describe, expect, it, vi } from 'vitest';

type QueryResult = { data: Record<string, unknown>[]; error: null };

const state = vi.hoisted(() => ({
  from: vi.fn(),
  filters: [] as { table: string; field: string; value: string }[],
  albums: [] as Record<string, unknown>[],
  artists: [] as Record<string, unknown>[],
  tracks: [] as Record<string, unknown>[],
}));

vi.mock('./db', () => ({ db: () => ({ from: state.from }) }));
vi.mock('./repo', () => ({ topArtists: vi.fn() }));
vi.mock('./read-cache', () => ({ cachedRead: (_key: string, load: () => unknown) => load() }));

import { albumCards, albumPage } from './catalogue';

beforeEach(() => {
  state.filters = [];
  state.albums = [
    {
      id: 'a1b2c3d4e5f6',
      title: 'First Release',
      artist_id: 'f6e5d4c3b2a1',
      legacy_slugs: ['first release--geet tone lab'],
    },
  ];
  state.artists = [{ id: 'f6e5d4c3b2a1', key: 'geet tone lab', name: 'Geet Tone Lab' }];
  state.tracks = [
    {
      id: '00000000-0000-4000-8000-000000000001',
      public_id: '123456abcdef',
      album_id: 'a1b2c3d4e5f6',
      title: 'Opening',
      artist: 'Geet Tone Lab',
      artist_keys: ['geet tone lab'],
      album: 'First Release',
      language: 'en',
      genre: null,
      duration_ms: null,
      waveform: null,
      status: 'ready',
    },
  ];
  process.env.NEXT_PUBLIC_MEDIA_URL = 'https://media.listengeet.com';
  state.from.mockImplementation((table: string) => {
    let field = '';
    let value = '';
    const result = () => ({
      data:
        table === 'tracks'
          ? state.tracks
          : table === 'artists'
            ? state.artists
            : table === 'albums'
              ? state.albums
              : [],
      error: null,
    });
    const query = {
      select: () => query,
      limit: () => query,
      order: () => query,
      range: () => query,
      eq: (column: string, filter: string) => {
        field = column;
        value = filter;
        state.filters.push({ table, field, value });
        return query;
      },
      contains: (column: string, values: string[]) => {
        field = column;
        value = values[0] ?? '';
        state.filters.push({ table, field, value });
        return query;
      },
      maybeSingle: async () => {
        const rows = table === 'albums' ? state.albums : state.artists;
        const data = rows.find((row) =>
          field === 'legacy_slugs'
            ? (row.legacy_slugs as string[] | undefined)?.includes(value)
            : row[field] === value,
        );
        return { data: data ?? null, error: null };
      },
      in: (column: string, values: string[]) => {
        if (table === 'tracks') return query;
        const rows = table === 'track_credits' ? [] : state.artists;
        return {
          data: rows.filter((row) => values.includes(String(row[column]))),
          error: null,
        };
      },
      then<TResult1 = QueryResult, TResult2 = never>(
        onfulfilled?: ((value: QueryResult) => TResult1 | PromiseLike<TResult1>) | null,
        onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
      ) {
        return Promise.resolve(result()).then(onfulfilled, onrejected);
      },
    };
    return query;
  });
});

describe('album page lookup', () => {
  it('resolves a new album slug by its short ID', async () => {
    const album = await albumPage('first-release-a1b2c3d4e5f6');

    expect(album).toMatchObject({
      id: 'a1b2c3d4e5f6',
      slug: 'first-release-a1b2c3d4e5f6',
      title: 'First Release',
      artist: 'Geet Tone Lab',
      tracks: [{ publicId: '123456abcdef', title: 'Opening' }],
    });
    expect(state.filters[0]).toEqual({
      table: 'albums',
      field: 'id',
      value: 'a1b2c3d4e5f6',
    });
  });

  it('resolves a retained legacy album slug', async () => {
    const album = await albumPage('first release--geet tone lab');

    expect(album).toMatchObject({ id: 'a1b2c3d4e5f6', title: 'First Release' });
    expect(state.filters[0]).toEqual({
      table: 'albums',
      field: 'legacy_slugs',
      value: 'first release--geet tone lab',
    });
  });

  it('lists albums with canonical IDs and covers only when they have ready tracks', async () => {
    const albums = await albumCards(1);

    expect(albums).toMatchObject([
      {
        id: 'a1b2c3d4e5f6',
        slug: 'first-release-a1b2c3d4e5f6',
        title: 'First Release',
        artistId: 'f6e5d4c3b2a1',
        artist: 'Geet Tone Lab',
        coverUrl: 'https://media.listengeet.com/covers/00000000-0000-4000-8000-000000000001.jpg',
      },
    ]);
  });
});
