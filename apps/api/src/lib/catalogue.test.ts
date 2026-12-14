import { describe, expect, it, vi } from 'vitest';
import { randomTracks, toTrackDto } from './catalogue';

const rpc = vi.hoisted(() => vi.fn());
vi.mock('./db', () => ({ db: () => ({ rpc }) }));

describe('public catalogue track mapping', () => {
  it('returns app fields without exposing database columns', () => {
    expect(
      toTrackDto({
        id: 'track-id',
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
      id: 'track-id',
      title: 'Morning Loop',
      artist: 'Geet Tone Lab',
      album: 'Generated Tones',
      language: 'en',
      genre: 'Ambient',
      durationMs: 45_000,
      waveform: Array.from({ length: 64 }, () => 12),
      coverUrl: '/api/cover/track-id',
    });
  });

  describe('random catalogue tracks', () => {
    it('uses the random RPC without caching and maps its rows', async () => {
      rpc.mockResolvedValue({
        data: [
          {
            id: 'random-id',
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
        id: 'random-id',
        title: 'Random song',
        coverUrl: '/api/cover/random-id',
      });
    });
  });
});
