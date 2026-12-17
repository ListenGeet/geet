import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/seo-sitemap', () => ({
  getSeoCatalogPage: vi.fn(),
  SEO_SITE: 'https://listengeet.com',
  SEO_SITEMAP_PAGE_SIZE: 1000,
  xmlEscape: (value: string) =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;'),
  xmlResponse: (body: string) =>
    new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}`, {
      headers: { 'Content-Type': 'application/xml; charset=utf-8' },
    }),
}));

import { getSeoCatalogPage } from '@/lib/seo-sitemap';
import { GET as getSitemapIndex } from './sitemap.xml/route';
import { GET as getSitemapShard } from './sitemap/[id]/route';

const catalogPage = {
  count: 1001,
  tracks: [{ slug: 'song-abc123def456', lastModified: '2025-01-01' }],
  artists: [{ slug: 'artist-def456abc123', lastModified: '2025-01-02' }],
  albums: [{ slug: 'album-a1b2c3d4e5f6', lastModified: '2025-01-03' }],
  playlists: [{ id: 'public-playlist', lastModified: '2025-01-04' }],
};

describe('sitemap', () => {
  beforeEach(() => vi.mocked(getSeoCatalogPage).mockReset());

  it('serves an index at /sitemap.xml with each catalogue child sitemap', async () => {
    vi.mocked(getSeoCatalogPage).mockResolvedValue(catalogPage);

    const response = await getSitemapIndex();
    const xml = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('application/xml');
    expect(xml).toContain('<sitemapindex');
    expect(xml).toContain('<loc>https://listengeet.com/sitemap/0</loc>');
    expect(xml).toContain('<loc>https://listengeet.com/sitemap/1</loc>');
    expect(xml).not.toContain('/search');
  });

  it('includes canonical catalogue links and excludes search', async () => {
    vi.mocked(getSeoCatalogPage).mockResolvedValue(catalogPage);

    const response = await getSitemapShard(new Request('https://listengeet.com/sitemap/0'), {
      params: Promise.resolve({ id: '0' }),
    });
    const xml = await response.text();

    expect(xml).toContain('<loc>https://listengeet.com/song/song-abc123def456</loc>');
    expect(xml).toContain('<loc>https://listengeet.com/artist/artist-def456abc123</loc>');
    expect(xml).toContain('<loc>https://listengeet.com/album/album-a1b2c3d4e5f6</loc>');
    expect(xml).toContain('<loc>https://listengeet.com/playlist/public-playlist</loc>');
    expect(xml).toContain('<loc>https://listengeet.com/artists</loc>');
    expect(xml).toContain('<loc>https://listengeet.com/albums</loc>');
    expect(xml).not.toContain('/search');
    expect(xml).not.toContain('/t/');
  });

  it('keeps only catalogue links outside the first shard', async () => {
    vi.mocked(getSeoCatalogPage).mockResolvedValue(catalogPage);

    const response = await getSitemapShard(new Request('https://listengeet.com/sitemap/1'), {
      params: Promise.resolve({ id: '1' }),
    });
    const xml = await response.text();

    expect(xml).toContain('<loc>https://listengeet.com/song/song-abc123def456</loc>');
    expect(xml).toContain('<loc>https://listengeet.com/artist/artist-def456abc123</loc>');
    expect(xml).toContain('<loc>https://listengeet.com/album/album-a1b2c3d4e5f6</loc>');
    expect(xml).not.toContain('<loc>https://listengeet.com/about</loc>');
    expect(xml).not.toContain('/search');
    expect(xml).not.toContain('/t/');
  });

  it('rejects invalid sitemap child IDs', async () => {
    const response = await getSitemapShard(new Request('https://listengeet.com/sitemap/no'), {
      params: Promise.resolve({ id: 'no' }),
    });

    expect(response.status).toBe(400);
    expect(getSeoCatalogPage).not.toHaveBeenCalled();
  });
});
