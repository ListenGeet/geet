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
vi.mock('@/lib/locale', () => ({ useLocale: () => ({ t: (key: string) => key }) }));
vi.mock('@/components/Icon', () => ({ Icon: () => null }));
vi.mock('@/components/catalogue/CatalogueComponents', () => ({
  ArtistCards: () => null,
  CoverCard: () => null,
  EmptyState: () => <div data-testid="empty-state" />,
  LoadingRows: () => null,
  Section: ({ children }: { children: ReactNode }) => <section>{children}</section>,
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
});

describe('HomeScreen initial data', () => {
  it.each(['guest', 'ready'] as const)(
    'does not refetch server data when auth resolves as %s',
    async (status) => {
      const { rerender } = render(<HomeScreen initialData={homeData} />);
      await screen.findByTestId('empty-state');
      mocks.status = status;
      rerender(<HomeScreen initialData={homeData} />);
      await act(async () => {
        await Promise.resolve();
      });

      expect(mocks.api).not.toHaveBeenCalled();
      expect(mocks.callApi).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['guest', 'callApi'],
    ['ready', 'api'],
  ] as const)('waits for auth before fetching fallback data for %s', async (status, method) => {
    mocks.api.mockResolvedValue(homeData);
    mocks.callApi.mockResolvedValue(homeData);
    const { rerender } = render(<HomeScreen initialData={null} />);
    await act(async () => {
      await Promise.resolve();
    });

    expect(mocks.api).not.toHaveBeenCalled();
    expect(mocks.callApi).not.toHaveBeenCalled();

    mocks.status = status;
    rerender(<HomeScreen initialData={null} />);
    await waitFor(() => expect(mocks[method]).toHaveBeenCalledTimes(1));
  });

  it('requests every selected language and reloads All after a filter', async () => {
    mocks.status = 'ready';
    mocks.api.mockResolvedValue(homeData);
    render(<HomeScreen initialData={homeData} />);
    await screen.findByTestId('empty-state');

    for (const [label, language] of [
      ['ਪੰਜਾਬੀ', 'pa'],
      ['हिन्दी', 'hi'],
      ['English', 'en'],
    ]) {
      fireEvent.click(screen.getByRole('button', { name: label }));
      await waitFor(() =>
        expect(mocks.api).toHaveBeenLastCalledWith(`/api/home?language=${language}`),
      );
    }

    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    await waitFor(() => expect(mocks.api).toHaveBeenLastCalledWith('/api/home'));
    expect(mocks.api).toHaveBeenCalledTimes(4);
  });
});
