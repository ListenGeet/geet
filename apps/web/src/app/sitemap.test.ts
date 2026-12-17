import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/seo-sitemap', () => ({
  getSeoCatalogPage: vi.fn(),
  SEO_SITE: 'https://listengeet.com',
  SEO_SITEMAP_PAGE_SIZE: 1000,
}));

import { getSeoCatalogPage } from '@/lib/seo-sitemap';
import sitemap, { generateSitemaps } from './sitemap';

const catalogPage = {
  count: 1001,
  tracks: [{ slug: 'song-abc123def456', lastModified: '2025-01-01' }],
  artists: [{ slug: 'artist-def456abc123', lastModified: '2025-01-02' }],
  albums: [{ slug: 'album-a1b2c3d4e5f6', lastModified: '2025-01-03' }],
  playlists: [{ id: 'public-playlist', lastModified: '2025-01-04' }],
};

describe('sitemap', () => {
  beforeEach(() => vi.mocked(getSeoCatalogPage).mockReset());

  it('creates a sitemap index shard per catalogue page', async () => {
    vi.mocked(getSeoCatalogPage).mockResolvedValue(catalogPage);

    await expect(generateSitemaps()).resolves.toEqual([{ id: '0' }, { id: '1' }]);
  });

  it('includes canonical catalogue links and excludes search', async () => {
    vi.mocked(getSeoCatalogPage).mockResolvedValue(catalogPage);

    const entries = await sitemap({ id: Promise.resolve('0') });
    const urls = entries.map(({ url }) => url);

    expect(urls).toContain('https://listengeet.com/song/song-abc123def456');
    expect(urls).toContain('https://listengeet.com/artist/artist-def456abc123');
    expect(urls).toContain('https://listengeet.com/album/album-a1b2c3d4e5f6');
    expect(urls).toContain('https://listengeet.com/playlist/public-playlist');
    expect(urls).toContain('https://listengeet.com/artists');
    expect(urls).toContain('https://listengeet.com/albums');
    expect(urls).not.toContain('https://listengeet.com/search');
    expect(urls.some((url) => url.includes('/t/'))).toBe(false);
  });

  it('keeps only catalogue links outside the first shard', async () => {
    vi.mocked(getSeoCatalogPage).mockResolvedValue(catalogPage);

    const entries = await sitemap({ id: Promise.resolve('1') });
    const urls = entries.map(({ url }) => url);

    expect(urls).toEqual([
      'https://listengeet.com/song/song-abc123def456',
      'https://listengeet.com/artist/artist-def456abc123',
      'https://listengeet.com/album/album-a1b2c3d4e5f6',
    ]);
  });

  it('keeps static pages available when the catalogue is unavailable', async () => {
    vi.mocked(getSeoCatalogPage).mockRejectedValueOnce(new Error('catalogue unavailable'));

    const entries = await sitemap({ id: Promise.resolve('0') });
    const urls = entries.map(({ url }) => url);

    expect(urls).toContain('https://listengeet.com/about');
    expect(urls).toContain('https://listengeet.com/download');
    expect(urls).not.toContain('https://listengeet.com/search');
  });
});
