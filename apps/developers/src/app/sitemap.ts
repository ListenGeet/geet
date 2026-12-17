import type { MetadataRoute } from 'next';
import { source } from '@/lib/source';

const siteUrl = 'https://developers.listengeet.com';

export default function sitemap(): MetadataRoute.Sitemap {
  const documentationPages: MetadataRoute.Sitemap = source.getPages().map((page) => ({
    url: new URL(page.url, siteUrl).toString(),
    changeFrequency: page.url === '/' ? 'weekly' : 'monthly',
    priority: page.url === '/' ? 1 : 0.7,
  }));

  return documentationPages;
}
