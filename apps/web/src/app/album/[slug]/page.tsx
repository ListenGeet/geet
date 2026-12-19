import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TrackRows } from '@/components/catalogue/CatalogueComponents';
import { JsonLd } from '@/components/seo/JsonLd';
import type { Track } from '@/components/player/types';
import { cdnAsset } from '@/lib/cdn';
import { artistPath, songPath } from '@/lib/seo-routes';
import { artistStructuredData, trackArtistsStructuredData } from '@/lib/seo-structured-data';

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
  const title = `${album.title} album by ${album.artist}`;
  const description = `Explore ${album.title} by ${album.artist} on ListenGeet. Browse the complete track list, view artist details, and discover more music to listen to or share.`;
  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
      languages: {
        en: canonicalPath,
        'x-default': canonicalPath,
      },
    },
    openGraph: {
      title,
      description,
      url: `https://listengeet.com${canonicalPath}`,
      siteName: 'ListenGeet',
      type: 'music.album',
      images: [`${canonicalPath}/opengraph-image`],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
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
          '@id': url,
          name: album.title,
          byArtist: artistStructuredData({ id: album.artistId, name: album.artist }),
          numTracks: album.tracks.length,
          track: album.tracks.map((track, index) => ({
            '@type': 'MusicRecording',
            '@id': `https://listengeet.com${songPath(track)}`,
            position: index + 1,
            name: track.title,
            url: `https://listengeet.com${songPath(track)}`,
            byArtist: trackArtistsStructuredData(track),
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
      <header className="playlist-banner">
        <div className="playlist-banner-art" aria-hidden="true">
          <Image
            src={cdnAsset(album.tracks[0]?.coverUrl ?? '/illustrations/cover-fallback.svg')}
            alt=""
            width={192}
            height={192}
            unoptimized
            style={{ gridColumn: '1 / -1', gridRow: '1 / -1' }}
          />
        </div>
        <div className="playlist-banner-copy">
          <span>ALBUM</span>
          <h1>{album.title}</h1>
          <p>
            Album by{' '}
            <Link href={artistPath({ id: album.artistId, name: album.artist })}>
              {album.artist}
            </Link>
          </p>
        </div>
      </header>
      <TrackRows tracks={album.tracks} source={album.title} />
    </main>
  );
}
