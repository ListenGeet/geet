import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  limited: vi.fn(),
  playlist: null as {
    id: string;
    name: string;
    owner_id: string;
    visibility: 'public' | 'unlisted';
    updated_at: string;
    playlist_tracks: unknown[];
  } | null,
  profile: null as { username: string | null; display_name: string | null } | null,
  profileError: null as { message: string } | null,
  tables: [] as string[],
}));

vi.mock('@/lib/db', () => ({
  db: () => ({
    from: (table: string) => {
      state.tables.push(table);
      const query = {
        select: () => query,
        eq: () => query,
        in: () => query,
        maybeSingle: async () => ({
          data: table === 'playlists' ? state.playlist : state.profile,
          error: table === 'profiles' ? state.profileError : null,
        }),
      };
      return query;
    },
  }),
}));

vi.mock('@/lib/route', () => ({
  limited: state.limited,
  serverError: () => new Response('Internal server error', { status: 500 }),
}));

import { GET } from './route';

const playlistId = '123e4567-e89b-42d3-a456-426614174000';
const call = () => new Request(`https://api.example.test/api/public/playlists/${playlistId}`);
const params = { params: Promise.resolve({ id: playlistId }) };

beforeEach(() => {
  state.limited.mockReset().mockResolvedValue(null);
  state.playlist = {
    id: playlistId,
    name: 'Public playlist',
    owner_id: 'profile-id',
    visibility: 'public',
    updated_at: '2026-01-01T00:00:00.000Z',
    playlist_tracks: [],
  };
  state.profile = { username: 'geet_user', display_name: 'Geet User' };
  state.profileError = null;
  state.tables = [];
});

describe('GET /api/public/playlists/{id}', () => {
  it('returns the public playlist owner using public profile fields', async () => {
    const response = await GET(call(), params);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      id: playlistId,
      owner: { username: 'geet_user', displayName: 'Geet User' },
    });
    expect(state.tables).toEqual(['playlists', 'profiles']);
  });

  it('does not expose owner details for unlisted playlists', async () => {
    state.playlist = { ...state.playlist!, visibility: 'unlisted' };

    const response = await GET(call(), params);
    expect(response.status).toBe(200);
    expect(await response.json()).not.toHaveProperty('owner');
    expect(state.tables).toEqual(['playlists']);
  });

  it('fails explicitly when the public owner lookup fails', async () => {
    state.profileError = { message: 'profile lookup failed' };

    const response = await GET(call(), params);
    expect(response.status).toBe(500);
  });
});
