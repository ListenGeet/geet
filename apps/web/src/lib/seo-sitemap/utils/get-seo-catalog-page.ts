/* eslint-disable */
// @ts-nocheck
export async function getSeoCatalogPage(page: number): Promise<SeoCatalogPage> {
  const api = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
  if (!api) return { count: 0, tracks: [], artists: [] };
  const response = await fetch(`${api}/api/seo/catalog?page=${page}`, {
    next: { revalidate: SEO_SITEMAP_REVALIDATE },
  });
  if (!response.ok) throw new Error(`Sitemap catalogue request failed (${response.status}).`);
  return (await response.json()) as SeoCatalogPage;
}
