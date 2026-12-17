import { auth } from '@clerk/nextjs/server';
import HomeScreen, { type HomeData } from './HomeScreen';
import type { Metadata } from 'next';
import { JsonLd } from '@/components/seo/JsonLd';
import { socialProfiles } from '@/lib/social';
import { cdnAsset } from '@/lib/cdn';

export const metadata: Metadata = {
  title: { absolute: 'Free Music With Friends, Songs & Playlists | ListenGeet' },
  description:
    'Discover free music, share songs, and listen together with friends on ListenGeet. Explore independent artists, new releases, and playlists made for every mood.',
  alternates: { canonical: '/', languages: { en: '/', 'x-default': '/' } },
  openGraph: {
    title: 'Free Music With Friends, Songs & Playlists | ListenGeet',
    description:
      'Discover free music, share songs, and listen together with friends on ListenGeet. Explore independent artists, new releases, and playlists made for every mood.',
    url: '/',
    siteName: 'ListenGeet',
    type: 'website',
    images: [cdnAsset('/og/geet-default-v2.jpg')],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Music With Friends, Songs & Playlists | ListenGeet',
    description:
      'Discover free music, share songs, and listen together with friends on ListenGeet. Explore independent artists, new releases, and playlists made for every mood.',
    images: [cdnAsset('/og/geet-default-v2.jpg')],
  },
};

async function getHomeData(token: string | null, authenticated: boolean): Promise<HomeData | null> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
  if (!apiUrl || (authenticated && !token)) return null;

  try {
    const response = token
      ? await fetch(`${apiUrl}/api/home`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        })
      : await fetch(`${apiUrl}/api/home`, { next: { revalidate: 60 } });
    if (!response.ok) return null;
    return (await response.json()) as HomeData;
  } catch {
    return null;
  }
}

export default async function HomePage() {
  const session = await auth();
  const authenticated = Boolean(session.userId);
  const token = authenticated ? await session.getToken() : null;
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebSite',
              '@id': 'https://listengeet.com/#website',
              name: 'ListenGeet',
              alternateName: 'Geet',
              url: 'https://listengeet.com',
              potentialAction: {
                '@type': 'SearchAction',
                target: 'https://listengeet.com/search?q={search_term_string}',
                'query-input': 'required name=search_term_string',
              },
            },
            {
              '@type': 'Organization',
              '@id': 'https://listengeet.com/#organization',
              name: 'ListenGeet',
              alternateName: 'Geet',
              url: 'https://listengeet.com',
              logo: cdnAsset('/icons/icon-512.png'),
              sameAs: socialProfiles.map(({ url }) => url),
            },
            {
              '@type': 'WebApplication',
              '@id': 'https://listengeet.com/#webapp',
              name: 'ListenGeet',
              alternateName: 'Geet',
              url: 'https://listengeet.com',
              applicationCategory: 'MusicApplication',
              operatingSystem: 'Web',
              description: 'Free music discovery and listening with friends.',
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
            },
          ],
        }}
      />
      <HomeScreen initialData={await getHomeData(token, authenticated)} />
    </>
  );
}
