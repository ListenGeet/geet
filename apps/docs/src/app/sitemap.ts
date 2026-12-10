import type { MetadataRoute } from 'next';
import { source } from '@/lib/source';

const siteUrl = 'https://docs.listengeet.com';

export default function sitemap(): MetadataRoute.Sitemap {
  const supportPages: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/help`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${siteUrl}/help/faq`,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${siteUrl}/help/troubleshooting`,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
  ];

  const documentationPages: MetadataRoute.Sitemap = source.getPages().map((page) => ({
    url: new URL(page.url, siteUrl).toString(),
    changeFrequency: 'monthly',
    priority: page.url === '/docs/getting-started' ? 0.9 : 0.7,
  }));

  return [
    {
      url: siteUrl,
      changeFrequency: 'weekly',
      priority: 1,
    },
    ...supportPages,
    ...documentationPages,
  ];
}
