import { getSeoCatalogPage, SEO_SITE, xmlEscape, xmlResponse } from '@/lib/seo-sitemap';

export const dynamic = 'force-dynamic';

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

type SitemapEntry = {
  url: string;
  lastModified?: string;
  changeFrequency: 'daily' | 'weekly' | 'monthly';
  priority: number;
};

function renderEntry({ url, lastModified, changeFrequency, priority }: SitemapEntry) {
  return `<url><loc>${xmlEscape(url)}</loc>${lastModified ? `<lastmod>${xmlEscape(lastModified)}</lastmod>` : ''}<changefreq>${changeFrequency}</changefreq><priority>${priority}</priority></url>`;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  const page = Number(id);
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(page)) {
    return new Response('Invalid sitemap page.', { status: 400 });
  }

  const catalog = await getSeoCatalogPage(page);
  const entries: SitemapEntry[] =
    page === 0
      ? staticPaths.map((path) => ({
          url: `${SEO_SITE}${path}`,
          changeFrequency: path === '/' ? 'daily' : 'monthly',
          priority: path === '/' ? 1 : 0.5,
        }))
      : [];
  entries.push(
    ...catalog.tracks.map(({ slug, lastModified }) => ({
      url: `${SEO_SITE}/song/${encodeURIComponent(slug)}`,
      lastModified,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    ...catalog.artists.map(({ slug, lastModified }) => ({
      url: `${SEO_SITE}/artist/${encodeURIComponent(slug)}`,
      lastModified,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
    ...(catalog.albums ?? []).map(({ slug, lastModified }) => ({
      url: `${SEO_SITE}/album/${encodeURIComponent(slug)}`,
      lastModified,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
  );
  if (page === 0) {
    entries.push(
      ...(catalog.playlists ?? []).map(({ id: playlistId, lastModified }) => ({
        url: `${SEO_SITE}/playlist/${encodeURIComponent(playlistId)}`,
        lastModified,
        changeFrequency: 'weekly' as const,
        priority: 0.5,
      })),
    );
  }
  return xmlResponse(
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.map(renderEntry).join('')}</urlset>`,
  );
}
