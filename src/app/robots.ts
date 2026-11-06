import type { MetadataRoute } from 'next';
import { appUrl } from '@/lib/env';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/search', '/artist/'],
        // Signed-in areas, private share links (/p/*), APIs and the dev tools are never indexed.
        disallow: [
          '/api/',
          '/p/',
          '/admin',
          '/library',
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
