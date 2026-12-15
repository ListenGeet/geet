import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/seo-sitemap', () => ({
  getSeoCatalogPage: vi.fn().mockRejectedValue(new Error('catalogue unavailable')),
  SEO_SITE: 'https://listengeet.com',
  SEO_SITEMAP_PAGE_SIZE: 500,
}));

import sitemap from './sitemap';

describe('sitemap', () => {
  it('includes static pages when the catalogue is unavailable', async () => {
    const entries = await sitemap();

    expect(entries.some((entry) => entry.url === 'https://listengeet.com/about')).toBe(true);
    expect(entries.some((entry) => entry.url === 'https://listengeet.com/download')).toBe(true);
  });
});
