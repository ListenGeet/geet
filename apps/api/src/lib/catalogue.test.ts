import { beforeEach, describe, expect, it, vi } from 'vitest';
import { randomTracks, toTrackDto } from './catalogue';

const rpc = vi.hoisted(() => vi.fn());
vi.mock('./db', () => ({ db: () => ({ rpc }) }));

beforeEach(() => {
  process.env.NEXT_PUBLIC_MEDIA_URL = 'https://media.listengeet.com';
});

describe('public catalogue track mapping', () => {
  it('returns app fields without exposing database columns', () => {
    expect(
      toTrackDto({
        id: '00000000-0000-4000-8000-000000000001',
        title: 'Morning Loop',
        artist: 'Geet Tone Lab',
        album: 'Generated Tones',
        language: 'en',
        genre: 'Ambient',
        duration_ms: 45_000,
        waveform: Array.from({ length: 64 }, () => 12),
        plays: 2,
        artist_key: 'geet tone lab',
        status: 'ready',
      }),
    ).toEqual({
      id: '00000000-0000-4000-8000-000000000001',
      title: 'Morning Loop',
      artist: 'Geet Tone Lab',
      album: 'Generated Tones',
      language: 'en',
      genre: 'Ambient',
      durationMs: 45_000,
      waveform: Array.from({ length: 64 }, () => 12),
      coverUrl: 'https://media.listengeet.com/covers/00000000-0000-4000-8000-000000000001.jpg',
    });
  });

  describe('random catalogue tracks', () => {
    it('uses the random RPC without caching and maps its rows', async () => {
      rpc.mockResolvedValue({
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

      expect(rpc).toHaveBeenCalledTimes(2);
      expect(rpc).toHaveBeenCalledWith('random_tracks', { p_language: 'pa', p_limit: 10 });
      expect(first).toEqual(second);
      expect(first[0]).toMatchObject({
        id: '00000000-0000-4000-8000-000000000002',
        title: 'Random song',
        coverUrl: 'https://media.listengeet.com/covers/00000000-0000-4000-8000-000000000002.jpg',
      });
    });
  });
});
