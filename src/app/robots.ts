import type { MetadataRoute } from 'next';
import { appUrl, isIndexable } from '@/lib/env';

export default function robots(): MetadataRoute.Robots {
  if (!isIndexable()) return { rules: [{ userAgent: '*', disallow: '/' }] };
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/search', '/artist/', '/privacy', '/terms', '/copyright'],
        // Signed-in areas, private share links (/p/*), APIs and the dev tools are never indexed.
        disallow: [
          '/api/',
          '/p/',
          '/admin',
          '/library',
          '/settings',
          '/playlists',
          '/friends',
          '/chat',
          '/inbox',
          '/jam',
          '/assistant',
          '/onboarding',
          '/dev',
          '/sign-in',
          '/sign-up',
        ],
      },
    ],
    sitemap: `${appUrl()}/sitemap.xml`,
    host: appUrl(),
  };
}
