import type { MetadataRoute } from 'next';
import { getSeoCatalogPage, SEO_SITE, SEO_SITEMAP_PAGE_SIZE } from '@/lib/seo-sitemap';

const staticPaths = ['/', '/about', '/download', '/search', '/terms', '/privacy', '/copyright'];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = staticPaths.map((path) => ({
    url: `${SEO_SITE}${path}`,
    changeFrequency: path === '/' ? 'daily' : 'monthly',
    priority: path === '/' ? 1 : 0.5,
  }));
  try {
    const first = await getSeoCatalogPage(0);
    const pages = Math.ceil(first.count / SEO_SITEMAP_PAGE_SIZE);
    for (let page = 0; page < pages; page += 1) {
      const catalog = page === 0 ? first : await getSeoCatalogPage(page);
      entries.push(
        ...catalog.tracks.map(({ id, lastModified }) => ({
          url: `${SEO_SITE}/t/${encodeURIComponent(id)}`,
          lastModified,
          changeFrequency: 'monthly' as const,
          priority: 0.7,
        })),
      );
      entries.push(
        ...catalog.artists.map((artist) => {
          const key = typeof artist === 'string' ? artist : artist.key;
          const lastModified = typeof artist === 'string' ? undefined : artist.lastModified;
          return {
            url: `${SEO_SITE}/artist/${encodeURIComponent(key)}`,
            ...(lastModified ? { lastModified } : {}),
            changeFrequency: 'weekly' as const,
            priority: 0.6,
          };
        }),
      );
      entries.push(
        ...(catalog.albums ?? []).map(({ slug, lastModified }) => ({
          url: `${SEO_SITE}/album/${encodeURIComponent(slug)}`,
          lastModified,
          changeFrequency: 'monthly' as const,
          priority: 0.5,
        })),
      );
      if (page === 0)
        entries.push(
          ...(catalog.playlists ?? []).map(({ id, lastModified }) => ({
            url: `${SEO_SITE}/playlist/${encodeURIComponent(id)}`,
            lastModified,
            changeFrequency: 'weekly' as const,
            priority: 0.5,
          })),
        );
    }
  } catch {
    // Keep static public pages available in the sitemap during catalogue outages.
  }
  return entries;
}
