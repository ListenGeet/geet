import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { AnchorHTMLAttributes, ImgHTMLAttributes, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  status: 'loading' as 'loading' | 'guest' | 'ready' | 'error',
  api: vi.fn(),
  callApi: vi.fn(),
}));

vi.mock('@/components/auth/MeProvider', () => ({
  useMe: () => ({ status: mocks.status, api: mocks.api }),
}));
vi.mock('@/components/player/PlayerProvider', () => ({
  usePlayer: () => ({ playTrack: vi.fn() }),
}));
vi.mock('@/lib/api', () => ({ callApi: mocks.callApi }));
vi.mock('@/lib/locale', () => ({
  useLocale: () => ({ t: (key: string) => (key === 'discover' ? 'Discover' : key) }),
}));
vi.mock('@/components/Icon', () => ({ Icon: () => null }));
vi.mock('@/components/catalogue/CatalogueComponents', () => ({
  ArtistCards: () => null,
  CoverCard: () => null,
  EmptyState: () => <div data-testid="empty-state" />,
  LoadingRows: () => null,
  Section: ({ title, children }: { title: string; children: ReactNode }) => (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  ),
  TrackRows: () => null,
}));
vi.mock('@/components/catalogue/PromoBanner', () => ({ default: () => null }));
vi.mock('next/image', () => ({
  default: ({ alt, ...props }: ImgHTMLAttributes<HTMLImageElement>) => <img alt={alt} {...props} />,
}));
vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import HomeScreen, { type HomeData } from './HomeScreen';

const homeData: HomeData = { newTracks: [], popular: [], artists: [] };

afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  mocks.status = 'loading';
  mocks.api.mockResolvedValue({ items: [] });
  mocks.callApi.mockResolvedValue({ items: [] });
});

describe('HomeScreen initial data', () => {
  it.each(['guest', 'ready'] as const)(
    'keeps server home data and fetches Discover when auth resolves as %s',
    async (status) => {
      const { rerender } = render(<HomeScreen initialData={homeData} />);
      await screen.findByTestId('empty-state');
      mocks.status = status;
      rerender(<HomeScreen initialData={homeData} />);
      await act(async () => {
        await Promise.resolve();
      });

      expect(mocks.api).not.toHaveBeenCalledWith('/api/home');
      expect(mocks.callApi).not.toHaveBeenCalledWith('/api/home');
      expect(mocks[status === 'ready' ? 'api' : 'callApi']).toHaveBeenCalledWith(
        '/api/tracks?sort=random&limit=10',
      );
      expect(screen.getByRole('heading', { name: 'Discover' })).toBeTruthy();
    },
  );

  it.each([
    ['guest', 'callApi'],
    ['ready', 'api'],
  ] as const)('waits for auth before fetching fallback data for %s', async (status, method) => {
    mocks.api.mockImplementation((path: string) =>
      Promise.resolve(path.startsWith('/api/tracks') ? { items: [] } : homeData),
    );
    mocks.callApi.mockImplementation((path: string) =>
      Promise.resolve(path.startsWith('/api/tracks') ? { items: [] } : homeData),
    );
    const { rerender } = render(<HomeScreen initialData={null} />);
    await act(async () => {
      await Promise.resolve();
    });

    expect(mocks.api).not.toHaveBeenCalled();
    expect(mocks.callApi).not.toHaveBeenCalled();

    mocks.status = status;
    rerender(<HomeScreen initialData={null} />);
    await waitFor(() => {
      expect(mocks[method]).toHaveBeenCalledWith('/api/home');
      expect(mocks[method]).toHaveBeenCalledWith('/api/tracks?sort=random&limit=10');
    });
  });

  it('requests every selected language and reloads All after a filter', async () => {
    mocks.status = 'ready';
    mocks.api.mockImplementation((path: string) =>
      Promise.resolve(path.startsWith('/api/tracks') ? { items: [] } : homeData),
    );
    render(<HomeScreen initialData={homeData} />);
    await screen.findByTestId('empty-state');

    for (const [label, language] of [
      ['ਪੰਜਾਬੀ', 'pa'],
      ['हिन्दी', 'hi'],
      ['English', 'en'],
    ]) {
      fireEvent.click(screen.getByRole('button', { name: label }));
      await waitFor(() => {
        expect(mocks.api).toHaveBeenCalledWith(`/api/home?language=${language}`);
        expect(mocks.api).toHaveBeenCalledWith(
          `/api/tracks?sort=random&limit=10&language=${language}`,
        );
      });
    }

    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    await waitFor(() => {
      expect(mocks.api).toHaveBeenCalledWith('/api/home');
      expect(mocks.api).toHaveBeenCalledWith('/api/tracks?sort=random&limit=10');
    });
  });

  it('fetches a fresh random list on each Home mount', async () => {
    mocks.status = 'guest';
    mocks.callApi.mockResolvedValue({ items: [] });
    const first = render(<HomeScreen initialData={homeData} />);
    await waitFor(() =>
      expect(mocks.callApi).toHaveBeenCalledWith('/api/tracks?sort=random&limit=10'),
    );
    first.unmount();

    render(<HomeScreen initialData={homeData} />);
    await waitFor(() => expect(mocks.callApi).toHaveBeenCalledTimes(2));
  });
});
