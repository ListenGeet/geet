import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { ArtistPage } from './ArtistPage';
import type { Track } from '@/components/player/types';
import { JsonLd } from '@/components/seo/JsonLd';
import Link from 'next/link';
import { slugWithId, type ArtistImageCredit } from '@geet/shared';
import { legacyArtistRedirectPath } from '../artist-route';

export const revalidate = 300;

export function generateStaticParams(): { name: string }[] {
  return [];
}

function shortMeta(value: string, max: number) {
  return value.length <= max ? value : `${value.slice(0, max - 1).trimEnd()}…`;
}

type ArtistData = {
  id: string;
  name: string;
  imageUrl?: string | null;
  imageCredit?: ArtistImageCredit | null;
  tracks: Track[];
  albums?: { id: string; title: string; artist: string; coverUrl?: string }[];
};

async function getArtist(key: string): Promise<{ artist: ArtistData } | { status: number } | null> {
  const api = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
  if (!api) return null;
  const response = await fetch(`${api}/api/artists/${encodeURIComponent(key)}`, {
    next: { revalidate: 300 },
  }).catch(() => null);
  if (!response) return null;
  if (!response.ok) return { status: response.status };
  const artist = (await response.json()) as ArtistData;
  const albumsResponse = await fetch(
    `${api}/api/artists/${encodeURIComponent(artist.id)}/albums?limit=100`,
    { next: { revalidate: 300 } },
  );
  if (!albumsResponse.ok)
    throw new Error(`Artist albums could not be loaded: ${albumsResponse.status}`);
  const albums = (await albumsResponse.json()) as {
    items: { id: string; title: string; artist: string; coverUrl?: string }[];
  };
  return { artist: { ...artist, albums: albums.items } };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ name: string }>;
}): Promise<Metadata> {
  const { name } = await params;
  const result = await getArtist(name);
  if (!result || !('artist' in result) || result.artist.tracks.length === 0)
    return { title: 'Artist', robots: { index: false, follow: false } };
  const { artist } = result;
  const canonicalPath = `/artist/${slugWithId(artist.name, artist.id)}`;
  return {
    title: shortMeta(`${artist.name} songs and albums`, 53),
    description: shortMeta(
      `Explore songs by ${artist.name} on ListenGeet. Browse recordings, find related releases, and listen to more music from this artist.`,
      130,
    ),
    alternates: {
      canonical: canonicalPath,
      languages: {
        en: canonicalPath,
        'x-default': canonicalPath,
      },
    },
    openGraph: {
      title: `${artist.name} songs and albums`,
      description: shortMeta(
        `Explore songs by ${artist.name} on ListenGeet. Browse recordings, find related releases, and listen to more music from this artist.`,
        130,
      ),
      url: `https://listengeet.com${canonicalPath}`,
      siteName: 'ListenGeet',
      type: 'website',
      images: [`${canonicalPath}/opengraph-image`],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${artist.name} songs and albums`,
      description: shortMeta(
        `Explore songs by ${artist.name} on ListenGeet. Browse recordings, find related releases, and listen to more music from this artist.`,
        130,
      ),
      images: [`${canonicalPath}/opengraph-image`],
    },
  };
}

export default async function Page({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const result = await getArtist(name);
  if (result && 'status' in result && result.status === 404) notFound();
  const artist = result && 'artist' in result ? result.artist : null;
  if (artist && artist.tracks.length === 0) notFound();
  const redirectPath = artist ? legacyArtistRedirectPath(name, artist.id, artist.name) : null;
  if (redirectPath) permanentRedirect(redirectPath);
  const canonicalPath = artist ? `/artist/${slugWithId(artist.name, artist.id)}` : '';
  return (
    <>
      {artist ? (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'MusicGroup',
            '@id': `https://listengeet.com${canonicalPath}`,
            name: artist.name,
            url: `https://listengeet.com${canonicalPath}`,
          }}
        />
      ) : null}
      {artist ? (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://listengeet.com' },
              {
                '@type': 'ListItem',
                position: 2,
                name: artist.name,
                item: `https://listengeet.com${canonicalPath}`,
              },
            ],
          }}
        />
      ) : null}
      {artist ? (
        <nav className="seo-breadcrumbs" aria-label="Breadcrumb">
          <ol>
            <li>
              <Link href="/">Home</Link>
            </li>
            <li aria-current="page">{artist.name}</li>
          </ol>
        </nav>
      ) : null}
      <ArtistPage artistKey={artist?.id ?? name} initialData={artist} />
    </>
  );
}
