import type { MetadataRoute } from 'next';
import {
  getSeoCatalogPage,
  SEO_SITE,
  SEO_SITEMAP_PAGE_SIZE,
  type SeoCatalogPage,
} from '@/lib/seo-sitemap';

const staticPaths = [
  '/',
  '/about',
  '/albums',
  '/artists',
  '/copyright',
  '/download',
  '/new',
  '/popular',
  '/privacy',
  '/terms',
];

export async function generateSitemaps(): Promise<{ id: string }[]> {
  try {
    const { count } = await getSeoCatalogPage(0);
    const pageCount = Math.max(1, Math.ceil(count / SEO_SITEMAP_PAGE_SIZE));
    return Array.from({ length: pageCount }, (_, page) => ({ id: String(page) }));
  } catch {
    return [{ id: '0' }];
  }
}

export default async function sitemap({
  id,
}: {
  id: Promise<string>;
}): Promise<MetadataRoute.Sitemap> {
  const page = Number(await id);
  if (!Number.isSafeInteger(page) || page < 0) throw new Error('Invalid sitemap page.');

  const entries: MetadataRoute.Sitemap =
    page === 0
      ? staticPaths.map((path) => ({
          url: `${SEO_SITE}${path}`,
          changeFrequency: path === '/' ? ('daily' as const) : ('monthly' as const),
          priority: path === '/' ? 1 : 0.5,
        }))
      : [];
  let catalog: SeoCatalogPage;
  try {
    catalog = await getSeoCatalogPage(page);
  } catch (error) {
    if (page !== 0) throw error;
    return entries;
  }
  entries.push(
    ...catalog.tracks.map(({ slug, lastModified }) => ({
      url: `${SEO_SITE}/song/${encodeURIComponent(slug)}`,
      lastModified,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  );
  entries.push(
    ...catalog.artists.map(({ slug, lastModified }) => ({
      url: `${SEO_SITE}/artist/${encodeURIComponent(slug)}`,
      lastModified,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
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
      ...(catalog.playlists ?? []).map(({ id: playlistId, lastModified }) => ({
        url: `${SEO_SITE}/playlist/${encodeURIComponent(playlistId)}`,
        lastModified,
        changeFrequency: 'weekly' as const,
        priority: 0.5,
      })),
    );
  return entries;
}
