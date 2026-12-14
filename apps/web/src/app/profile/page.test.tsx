import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api';

const mocks = vi.hoisted(() => ({
  api: vi.fn(),
  refresh: vi.fn(),
  me: {
    id: 'p1',
    username: 'old_name',
    displayName: 'Listener',
    avatarUrl: null,
    role: 'user',
    language: 'en',
    musicLanguages: [],
    favouriteArtists: [],
    showListening: 'friends',
    acceptRequests: 'everyone',
    emailNews: false,
    autoplaySimilar: true,
    showLyrics: true,
    keepScreenAwake: false,
    onboarded: true,
    usernameChangeableAt: null,
    counts: { favourites: 0, playlists: 0, friends: 0 },
  },
}));

vi.mock('@/components/auth/MeProvider', () => ({
  useMe: () => ({ me: mocks.me, api: mocks.api, refresh: mocks.refresh, status: 'ready' }),
}));
vi.mock('@/lib/locale', () => ({ useLocale: () => ({ language: 'en', setLanguage: vi.fn() }) }));
vi.mock('@/lib/offline', () => ({
  offlineUsage: vi.fn().mockResolvedValue(0),
  readOffline: vi.fn().mockReturnValue([]),
  removeOffline: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

import ProfilePage from './page';

beforeEach(() => {
  mocks.api
    .mockReset()
    .mockImplementation((path: string) =>
      Promise.resolve(
        path === '/api/uploads'
          ? { canUpload: false, items: [] }
          : path === '/api/push/subscribe'
            ? { subscribed: false, prefs: null }
            : { items: [] },
      ),
    );
  mocks.refresh.mockReset().mockResolvedValue(undefined);
});

afterEach(cleanup);

describe('ProfilePage username settings', () => {
  it('uses PUT /api/me/username and displays the API error message', async () => {
    const message = 'You changed your username recently. Try again later.';
    mocks.api.mockImplementation((path: string) =>
      path === '/api/me/username'
        ? Promise.reject(new ApiError(422, 'invalid', message))
        : Promise.resolve(
            path === '/api/uploads'
              ? { canUpload: false, items: [] }
              : path === '/api/push/subscribe'
                ? { subscribed: false, prefs: null }
                : { items: [] },
          ),
    );
    render(<ProfilePage />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Username' }), {
      target: { value: 'new_name' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Change username' }));

    expect(await screen.findByText(message)).toBeTruthy();
    expect(mocks.api).toHaveBeenCalledWith('/api/me/username', {
      method: 'PUT',
      body: { username: 'new_name' },
    });
  });
});
