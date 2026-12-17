import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/seo/JsonLd';
import type { Track } from '@/components/player/types';
import { artistPath, songPath } from '@/lib/seo-routes';

type Album = {
  id: string;
  slug: string;
  title: string;
  artist: string;
  artistId: string;
  tracks: Track[];
};
async function getAlbum(slug: string): Promise<Album | null> {
  const api = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
  if (!api) return null;
  const response = await fetch(`${api}/api/albums/${encodeURIComponent(slug)}`, {
    next: { revalidate: 300 },
  }).catch(() => null);
  if (!response?.ok) return null;
  return response.json() as Promise<Album>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const album = await getAlbum(slug);
  if (!album) return { title: 'Album', robots: { index: false, follow: false } };
  const canonicalPath = `/album/${album.slug}`;
  return {
    title: `${album.title} by ${album.artist}`,
    description: `Explore ${album.title} by ${album.artist} on Geet. Browse the complete track list, view artist details, and discover more music to listen to or share.`,
    alternates: {
      canonical: canonicalPath,
      languages: {
        en: canonicalPath,
        'x-default': canonicalPath,
      },
    },
    openGraph: {
      title: `${album.title} by ${album.artist}`,
      description: `Explore ${album.title} by ${album.artist} on Geet. Browse the complete track list, view artist details, and discover more music to listen to or share.`,
      url: `https://listengeet.com${canonicalPath}`,
      siteName: 'Geet',
      type: 'music.album',
      images: [`${canonicalPath}/opengraph-image`],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${album.title} by ${album.artist}`,
      description: `Explore ${album.title} by ${album.artist} on Geet. Browse the complete track list, view artist details, and discover more music to listen to or share.`,
      images: [`${canonicalPath}/opengraph-image`],
    },
  };
}

export default async function AlbumPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const album = await getAlbum(slug);
  if (!album) notFound();
  const canonicalPath = `/album/${album.slug}`;
  const url = `https://listengeet.com${canonicalPath}`;
  return (
    <main className="page">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'MusicAlbum',
          name: album.title,
          byArtist: { '@type': 'MusicGroup', name: album.artist },
          numTracks: album.tracks.length,
          track: album.tracks.map((track, index) => ({
            '@type': 'MusicRecording',
            position: index + 1,
            name: track.title,
            url: `https://listengeet.com${songPath(track)}`,
          })),
          url,
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://listengeet.com' },
            { '@type': 'ListItem', position: 2, name: album.title, item: url },
          ],
        }}
      />
      <nav className="seo-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link> / {album.title}
      </nav>
      <h1>{album.title}</h1>
      <p>
        Album by{' '}
        <Link href={artistPath({ id: album.artistId, name: album.artist })}>{album.artist}</Link>
      </p>
      <ol>
        {album.tracks.map((track) => (
          <li key={track.id}>
            <Link href={songPath(track)}>{track.title}</Link>
          </li>
        ))}
      </ol>
    </main>
  );
}
