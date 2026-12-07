import type { MetadataRoute } from 'next';
export default async function robots(): Promise<MetadataRoute.Robots> {
  if (process.env.VERCEL_ENV !== 'production') {
    return { rules: { userAgent: '*', disallow: '/' } };
  }
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/',
        '/sign-in/',
        '/sign-up/',
        '/profile/',
        '/settings/',
        '/chat/',
        '/friends/',
        '/jam/',
        '/j/',
        '/offline',
        '/admin/',
        '/reports/',
        '/assistant/',
        '/library/',
        '/upload/',
        '/onboarding/',
        '/?*',
        '/*?*',
      ],
    },
    sitemap: 'https://listengeet.com/sitemap.xml',
    host: 'https://listengeet.com',
  };
}
