import type { MetadataRoute } from 'next';
import { appUrl } from '@/lib/env';
import { db } from '@/lib/supabase-admin';
import { primaryArtist } from '@/lib/artist';

export const dynamic = 'force-dynamic';

/** Home, search and one entry per artist in the catalog. Falls back to the static pages if the database is unreachable. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl();
  const pages: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/search`, changeFrequency: 'weekly', priority: 0.5 },
    { url: `${base}/privacy`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${base}/terms`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${base}/copyright`, changeFrequency: 'yearly', priority: 0.2 },
  ];
  try {
    const { data } = await db().from('tracks').select('artist').eq('status', 'ready').limit(5000);
    const names = new Map<string, string>();
    for (const r of data ?? []) {
      const n = primaryArtist(String(r.artist ?? ''));
      if (n && n.toLowerCase() !== 'unknown artist') names.set(n.toLowerCase(), n);
    }
    for (const n of [...names.values()].slice(0, 1000)) {
      pages.push({
        url: `${base}/artist/${encodeURIComponent(n)}`,
        changeFrequency: 'weekly',
        priority: 0.6,
      });
    }
  } catch {
    // Keep the static entries.
  }
  return pages;
}
