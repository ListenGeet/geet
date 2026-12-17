import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TrackSharePage } from '@/app/t/[id]/TrackSharePage';
import type { Track } from '@/components/player/types';
import { JsonLd } from '@/components/seo/JsonLd';
import { RelatedSongs } from './RelatedSongs';
import { albumPath, songPath } from '@/lib/seo-routes';
import { trackArtistsStructuredData } from '@/lib/seo-structured-data';

export const revalidate = 300;

export function generateStaticParams(): { slug: string }[] {
  return [];
}

type Params = { params: Promise<{ slug: string }> };

async function getTrack(slug: string): Promise<{ track: Track } | { status: number } | null> {
  const api = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
  if (!api) return null;
  const response = await fetch(`${api}/api/tracks/${encodeURIComponent(slug)}`, {
    next: { revalidate: 300 },
  });
  if (!response.ok) return { status: response.status };
  const payload = (await response.json()) as { track: Track };
  return { track: payload.track };
}

async function getRelatedTracks(id: string): Promise<Track[]> {
  const api = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
  if (!api) return [];
  const response = await fetch(`${api}/api/tracks/${encodeURIComponent(id)}/related`, {
    next: { revalidate: 300 },
  });
  if (!response.ok) throw new Error(`Related songs request failed (${response.status}).`);
  const payload = (await response.json()) as { items: Track[] };
  return payload.items;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const result = await getTrack(slug);
  if (!result || !('track' in result))
    return { title: 'Song', robots: { index: false, follow: false } };
  const { track } = result;
  const canonicalPath = songPath(track);
  const title = `${track.title} song by ${track.artist}`;
  const description = `Listen to ${track.title} by ${track.artist} on ListenGeet. Explore its artist, album, and more music to discover and share.`;
  return {
    title,
    description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      title,
      description,
      type: 'music.song',
      url: `https://listengeet.com${canonicalPath}`,
      images: [`/t/${encodeURIComponent(track.id)}/opengraph-image`],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [`/t/${encodeURIComponent(track.id)}/opengraph-image`],
    },
  };
}

export default async function SongPage({ params }: Params) {
  const { slug } = await params;
  const result = await getTrack(slug);
  if (result && 'status' in result && [404, 410].includes(result.status)) notFound();
  const track = result && 'track' in result ? result.track : null;
  const canonicalPath = track ? songPath(track) : `/song/${encodeURIComponent(slug)}`;
  const relatedTracks = track ? await getRelatedTracks(track.id) : [];

  return (
    <>
      {track ? (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'MusicRecording',
            '@id': `https://listengeet.com${canonicalPath}`,
            name: track.title,
            byArtist: trackArtistsStructuredData(track),
            ...(track.album && track.albumId
              ? {
                  inAlbum: {
                    '@type': 'MusicAlbum',
                    '@id': `https://listengeet.com${albumPath(track.album, track.albumId)}`,
                    name: track.album,
                  },
                }
              : {}),
            url: `https://listengeet.com${canonicalPath}`,
          }}
        />
      ) : null}
      {track ? (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://listengeet.com' },
              {
                '@type': 'ListItem',
                position: 2,
                name: track.title,
                item: `https://listengeet.com${canonicalPath}`,
              },
            ],
          }}
        />
      ) : null}
      {track ? (
        <nav className="seo-breadcrumbs" aria-label="Breadcrumb">
          <ol>
            <li>
              <Link href="/">Home</Link>
            </li>
            <li aria-current="page">{track.title}</li>
          </ol>
        </nav>
      ) : null}
      <TrackSharePage
        id={slug}
        initialTrack={track}
        relatedSongs={track ? <RelatedSongs tracks={relatedTracks} /> : null}
      />
    </>
  );
}
