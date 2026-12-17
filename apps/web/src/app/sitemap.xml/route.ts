import {
  getSeoCatalogPage,
  SEO_SITE,
  SEO_SITEMAP_PAGE_SIZE,
  xmlEscape,
  xmlResponse,
} from '@/lib/seo-sitemap';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  const { count } = await getSeoCatalogPage(0);
  const pageCount = Math.max(1, Math.ceil(count / SEO_SITEMAP_PAGE_SIZE));
  const sitemaps = Array.from({ length: pageCount }, (_, page) => {
    const url = `${SEO_SITE}/sitemap/${page}`;
    return `<sitemap><loc>${xmlEscape(url)}</loc></sitemap>`;
  });
  return xmlResponse(
    `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemaps.join('')}</sitemapindex>`,
  );
}
