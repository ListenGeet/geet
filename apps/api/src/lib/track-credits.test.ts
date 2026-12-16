import { describe, expect, it } from 'vitest';
import { mergeCredits, parseCreditFields } from './track-credits';

describe('track credits', () => {
  it('merges roles per artist in stable display order with main artists first', () => {
    expect(
      mergeCredits(
        [
          { artist_id: 'composer', role: 'composer', position: 0 },
          { artist_id: 'main', role: 'lyricist', position: 1 },
          { artist_id: 'main', role: 'main_artist', position: 1 },
          { artist_id: 'main', role: 'composer', position: 2 },
          { artist_id: 'producer', role: 'producer', position: 0 },
        ],
        new Map([
          ['composer', 'Composer Name'],
          ['main', 'Main Artist'],
          ['producer', 'Producer Name'],
        ]),
      ),
    ).toEqual([
      {
        artistId: 'main',
        name: 'Main Artist',
        roles: ['main_artist', 'composer', 'lyricist'],
      },
      { artistId: 'composer', name: 'Composer Name', roles: ['composer'] },
      { artistId: 'producer', name: 'Producer Name', roles: ['producer'] },
    ]);
  });

  it('normalizes and deduplicates comma-separated credit names per role', () => {
    expect(
      parseCreditFields({
        composer: '  Ａｎｕｐ, Anup, Composer Two ',
        lyricist: 'Poet',
      }),
    ).toEqual([
      { name: 'Anup', key: 'anup', role: 'composer', position: 0 },
      { name: 'Composer Two', key: 'composer two', role: 'composer', position: 2 },
      { name: 'Poet', key: 'poet', role: 'lyricist', position: 0 },
    ]);
  });
});
