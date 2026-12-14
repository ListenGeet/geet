import type { MetadataRoute } from 'next';
import { source } from '@/lib/source';

const siteUrl = 'https://docs.listengeet.com';

export default function sitemap(): MetadataRoute.Sitemap {
  const documentationPages: MetadataRoute.Sitemap = source.getPages().map((page) => ({
    url: new URL(page.url, siteUrl).toString(),
    changeFrequency: page.url === '/' ? 'weekly' : 'monthly',
    priority:
      page.url === '/' ? 1 : page.url === '/faq' || page.url === '/troubleshooting' ? 0.6 : 0.7,
  }));

  return documentationPages;
}
