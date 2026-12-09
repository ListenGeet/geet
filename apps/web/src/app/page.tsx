import { auth } from '@clerk/nextjs/server';
import HomeScreen, { type HomeData } from './HomeScreen';
import type { Metadata } from 'next';
import { JsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: { absolute: 'ListenGeet: Free, ad-free music' },
  description: 'Listen to music with friends, jam together, share songs, and build your library.',
  alternates: { canonical: 'https://listengeet.com' },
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
              name: 'Geet',
              url: 'https://listengeet.com',
              potentialAction: {
                '@type': 'SearchAction',
                target: 'https://listengeet.com/search?q={search_term_string}',
                'query-input': 'required name=search_term_string',
              },
            },
            {
              '@type': 'Organization',
              name: 'Geet',
              url: 'https://listengeet.com',
              logo: 'https://listengeet.com/icons/icon-512.png',
            },
          ],
        }}
      />
      <HomeScreen initialData={await getHomeData(token, authenticated)} />
    </>
  );
}
