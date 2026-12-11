import type { MetadataRoute } from 'next';
import { isNonProductionSite } from '@/lib/site';

const site = 'https://listengeet.com';
const privatePaths = [
  '/sign-in',
  '/sign-up',
  '/account',
  '/settings',
  '/jam',
  '/chat',
  '/friends',
  '/admin',
];

export default function robots(): MetadataRoute.Robots {
  const preview =
    isNonProductionSite(process.env.NEXT_PUBLIC_APP_URL) || process.env.VERCEL_ENV === 'preview';
  return {
    rules: preview
      ? { userAgent: '*', disallow: '/' }
      : [
          {
            userAgent: '*',
            allow: '/',
            disallow: [
              '/api/',
              ...privatePaths,
              '/j/',
              '/profile/',
              '/library/',
              '/assistant/',
              '/upload/',
              '/onboarding/',
              '/reports/',
              '/offline',
            ],
          },
        ],
    sitemap: `${site}/sitemap.xml`,
    host: site,
  };
}
