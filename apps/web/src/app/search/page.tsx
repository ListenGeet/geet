import { SearchScreen } from './SearchScreen';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Search music',
  description:
    'Search ListenGeet for songs, artists, albums, and music across a growing catalogue. Find a track, explore an artist, and share what you hear.',
  alternates: { canonical: '/search', languages: { en: '/search', 'x-default': '/search' } },
  openGraph: {
    title: 'Search music',
    description:
      'Search ListenGeet for songs, artists, albums, and music across a growing catalogue. Find a track, explore an artist, and share what you hear.',
    url: '/search',
    siteName: 'ListenGeet',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Search music',
    description:
      'Search ListenGeet for songs, artists, albums, and music across a growing catalogue. Find a track, explore an artist, and share what you hear.',
  },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; language?: string; genre?: string }>;
}) {
  const params = await searchParams;
  return (
    <SearchScreen
      initialQuery={params.q ?? ''}
      initialLanguage={params.language}
      initialGenre={params.genre}
    />
  );
}
