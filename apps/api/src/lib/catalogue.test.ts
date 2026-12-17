import { beforeEach, describe, expect, it, vi } from 'vitest';
import { randomTracks, resolveArtist, toTrackDto, trackById } from './catalogue';

const state = vi.hoisted(() => ({
  rpc: vi.fn(),
  from: vi.fn(),
  tracks: [] as { id: string; public_id: string }[],
  filters: [] as { table: string; field: string; value: string }[],
  artists: [
    {
      id: 'abc123def456',
      key: 'geet tone lab',
      name: 'Geet Tone Lab',
      legacy_slugs: ['legacy artist alias'],
    },
    { id: 'def456abc123', key: 'random artist', name: 'Random artist' },
  ],
  credits: [
    {
      track_id: '00000000-0000-4000-8000-000000000001',
      artist_id: 'abc123def456',
      role: 'main_artist',
      position: 0,
    },
  ],
}));
vi.mock('./db', () => ({ db: () => ({ rpc: state.rpc, from: state.from }) }));

beforeEach(() => {
  state.rpc.mockReset();
  state.tracks = [];
  state.filters = [];
  process.env.NEXT_PUBLIC_MEDIA_URL = 'https://media.listengeet.com';
  state.from.mockImplementation((table: string) => {
    let field = '';
    let value = '';
    const query = {
      select: () => query,
      in: async (column: string, keys: string[]) => ({
        data:
          table === 'track_credits'
            ? state.credits.filter((credit) => keys.includes(credit.track_id))
            : state.artists.filter((artist) =>
                keys.includes(column === 'id' ? artist.id : artist.key),
              ),
        error: null,
      }),
      eq: (_field: string, _value: string) => {
        field = _field;
        value = _value;
        state.filters.push({ table, field, value });
        return query;
      },
      contains: (_field: string, values: string[]) => {
        field = _field;
        value = values[0] ?? '';
        state.filters.push({ table, field, value });
        return query;
      },
      maybeSingle: async () => ({
        data:
          table === 'tracks'
            ? (state.tracks.find((track) => track[field as 'id' | 'public_id'] === value) ?? null)
            : (state.artists.find((artist) =>
                field === 'legacy_slugs'
                  ? artist.legacy_slugs?.includes(value)
                  : artist[field === 'id' ? 'id' : 'key'] === value,
              ) ?? null),
        error: null,
      }),
    };
    return query;
  });
});

describe('public catalogue track mapping', () => {
  it('returns artist IDs without exposing database columns', async () => {
    expect(
      await toTrackDto({
        id: '00000000-0000-4000-8000-000000000001',
        title: 'Morning Loop',
        artist: 'Geet Tone Lab',
        album_id: 'album123def45',
        album: 'Generated Tones',
        language: 'en',
        genre: 'Ambient',
        duration_ms: 45_000,
        waveform: Array.from({ length: 64 }, () => 12),
        has_lyrics: true,
        plays: 2,
        artist_key: 'geet tone lab',
        status: 'ready',
      }),
    ).toEqual({
      id: '00000000-0000-4000-8000-000000000001',
      albumId: 'album123def45',
      title: 'Morning Loop',
      artist: 'Geet Tone Lab',
      artists: [{ id: 'abc123def456', name: 'Geet Tone Lab' }],
      credits: [{ artistId: 'abc123def456', name: 'Geet Tone Lab', roles: ['main_artist'] }],
      hasLyrics: true,
      album: 'Generated Tones',
      language: 'en',
      genre: 'Ambient',
      durationMs: 45_000,
      waveform: Array.from({ length: 64 }, () => 12),
      coverUrl: 'https://media.listengeet.com/covers/00000000-0000-4000-8000-000000000001.jpg',
    });
  });

  it('resolves artist IDs first, supports legacy keys, and returns unknown for missing values', async () => {
    await expect(resolveArtist('abc123def456')).resolves.toMatchObject({
      id: 'abc123def456',
      key: 'geet tone lab',
    });
    await expect(resolveArtist('Geet Tone Lab')).resolves.toMatchObject({
      id: 'abc123def456',
      key: 'geet tone lab',
    });
    await expect(resolveArtist('missing artist')).resolves.toBeNull();
  });

  it('resolves artist slug IDs using the database artist ID', async () => {
    await expect(resolveArtist('geet-tone-lab-abc123def456')).resolves.toMatchObject({
      id: 'abc123def456',
      key: 'geet tone lab',
    });
    expect(state.filters.at(-1)).toEqual({ table: 'artists', field: 'id', value: 'abc123def456' });
  });

  it('resolves retained legacy artist slugs after trying normalized artist keys', async () => {
    await expect(resolveArtist('legacy artist alias')).resolves.toMatchObject({
      id: 'abc123def456',
      key: 'geet tone lab',
    });
    expect(state.filters.slice(-2)).toEqual([
      { table: 'artists', field: 'key', value: 'legacy artist alias' },
      { table: 'artists', field: 'legacy_slugs', value: 'legacy artist alias' },
    ]);
  });

  it('resolves new song slugs by public ID and keeps UUID lookups unchanged', async () => {
    state.tracks = [
      {
        id: '00000000-0000-4000-8000-000000000001',
        public_id: 'a1b2c3d4e5f6',
      },
    ];

    await expect(trackById('morning-loop-a1b2c3d4e5f6')).resolves.toMatchObject({
      id: '00000000-0000-4000-8000-000000000001',
    });
    expect(state.filters.at(-1)).toEqual({
      table: 'tracks',
      field: 'public_id',
      value: 'a1b2c3d4e5f6',
    });

    await expect(trackById('00000000-0000-4000-8000-000000000001')).resolves.toMatchObject({
      public_id: 'a1b2c3d4e5f6',
    });
    expect(state.filters.at(-1)).toEqual({
      table: 'tracks',
      field: 'id',
      value: '00000000-0000-4000-8000-000000000001',
    });
  });

  it('deduplicates main artists after Unicode normalization and case folding', async () => {
    const dto = await toTrackDto({
      id: '00000000-0000-4000-8000-000000000003',
      title: 'Duplicate credits',
      artist: 'Geet Tone Lab, geet tone lab, Ｇｅｅｔ Ｔｏｎｅ Ｌａｂ',
      album: null,
      language: null,
      genre: null,
      duration_ms: null,
      waveform: null,
    });
    expect(dto.artists).toEqual([{ id: 'abc123def456', name: 'Geet Tone Lab' }]);
    expect(dto.hasLyrics).toBe(false);
  });

  describe('random catalogue tracks', () => {
    it('uses the random RPC without caching and maps its rows', async () => {
      state.rpc.mockResolvedValue({
        data: [
          {
            id: '00000000-0000-4000-8000-000000000002',
            title: 'Random song',
            artist: 'Random artist',
            album: null,
            language: 'pa',
            genre: null,
            duration_ms: null,
            waveform: null,
          },
        ],
        error: null,
      });

      const first = await randomTracks(10, 'pa');
      const second = await randomTracks(10, 'pa');

      expect(state.rpc).toHaveBeenCalledTimes(2);
      expect(state.rpc).toHaveBeenCalledWith('random_tracks', { p_language: 'pa', p_limit: 10 });
      expect(first).toEqual(second);
      expect(first[0]).toMatchObject({
        id: '00000000-0000-4000-8000-000000000002',
        title: 'Random song',
        coverUrl: 'https://media.listengeet.com/covers/00000000-0000-4000-8000-000000000002.jpg',
      });
    });
  });
});
