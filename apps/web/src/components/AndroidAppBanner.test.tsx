import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AndroidAppBanner } from './AndroidAppBanner';

vi.mock('next/navigation', () => ({
  usePathname: () => window.location.pathname,
}));

const androidChrome =
  'Mozilla/5.0 (Linux; Android 14; Pixel) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36';

describe('AndroidAppBanner', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState({}, '', '/');
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(androidChrome);
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }));
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('shows the full app promotion with a Chrome intent link', async () => {
    render(<AndroidAppBanner />);

    await waitFor(() => expect(screen.getByText('Geet is better on the app')).toBeTruthy());
    expect(screen.getByText('Offline listening')).toBeTruthy();
    expect(screen.getByText('Plays with the screen off')).toBeTruthy();
    expect(screen.getByText('Jam and chat alerts')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Get the app' }).getAttribute('href')).toContain(
      'intent://localhost:3000/',
    );
    expect(screen.getByRole('link', { name: 'Get the app' }).getAttribute('href')).toContain(
      'package=com.listengeet.app',
    );
  });

  it('uses the slim variant and deep link on shared pages', async () => {
    window.history.replaceState({}, '', '/t/shared-track?source=chat#song');
    render(<AndroidAppBanner />);

    await waitFor(() => expect(screen.getByText('Open in the Geet app')).toBeTruthy());
    expect(screen.queryByText('Offline listening')).toBeNull();
    expect(screen.getByRole('link', { name: 'Open in app' }).getAttribute('href')).toContain(
      'intent://localhost:3000/t/shared-track?source=chat#Intent;',
    );
    expect(screen.getByRole('link', { name: 'Open in app' }).getAttribute('href')).toContain(
      'S.browser_fallback_url=http%3A%2F%2Flocalhost%3A3000%2Fdownload',
    );
  });

  it('uses the download page in non-Chrome Android browsers', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Firefox/132.0',
    );
    render(<AndroidAppBanner />);

    await waitFor(() => expect(screen.getByText('Geet is better on the app')).toBeTruthy());
    expect(screen.getByRole('link', { name: 'Get the app' }).getAttribute('href')).toBe(
      '/download',
    );
  });

  it('persists dismissal for 14 days', async () => {
    render(<AndroidAppBanner />);
    await waitFor(() => expect(screen.getByText('Geet is better on the app')).toBeTruthy());
    screen.getByRole('button', { name: 'Dismiss Android app banner' }).click();
    await waitFor(() => expect(screen.queryByText('Geet is better on the app')).toBeNull());
    const expiresAt = Number(localStorage.getItem('geet-android-app-banner-dismissed'));
    expect(expiresAt).toBeGreaterThan(Date.now());
    expect(expiresAt).toBeLessThanOrEqual(Date.now() + 14 * 24 * 60 * 60 * 1000);
  });

  it('does not show on the download page or inside an Android WebView', async () => {
    window.history.replaceState({}, '', '/download');
    render(<AndroidAppBanner />);
    await waitFor(() => expect(window.matchMedia).not.toHaveBeenCalled());
    expect(screen.queryByText('Geet is better on the app')).toBeNull();

    cleanup();
    window.history.replaceState({}, '', '/');
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36',
    );
    render(<AndroidAppBanner />);
    await waitFor(() => expect(window.matchMedia).not.toHaveBeenCalled());
    expect(screen.queryByText('Geet is better on the app')).toBeNull();
  });

  it('does not show when running as a standalone app', async () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }));
    render(<AndroidAppBanner />);
    await waitFor(() => expect(window.matchMedia).toHaveBeenCalled());
    expect(screen.queryByText('Geet is better on the app')).toBeNull();
  });
});
