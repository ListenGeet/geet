import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { OwnerPlaylistPage } from './OwnerPlaylistPage';
import { TrackRows } from '@/components/catalogue/CatalogueComponents';
import { JsonLd } from '@/components/seo/JsonLd';
import type { Track } from '@/components/player/types';
import { cdnAsset } from '@/lib/cdn';
import { songPath } from '@/lib/seo-routes';
import { trackArtistsStructuredData } from '@/lib/seo-structured-data';

type SharedPlaylist = {
  id: string;
  name: string;
  visibility: 'public' | 'unlisted';
  owner?: { username: string | null; displayName: string | null } | null;
  tracks: (Track & { position: number })[];
};
async function getShared(id: string): Promise<SharedPlaylist | null> {
  const api = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
  if (!api) return null;
  const response = await fetch(`${api}/api/public/playlists/${encodeURIComponent(id)}`, {
    next: { revalidate: 120 },
  }).catch(() => null);
  if (!response?.ok) return null;
  return response.json() as Promise<SharedPlaylist>;
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ edit?: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if ((await searchParams).edit === '1')
    return { title: 'Edit playlist', robots: { index: false, follow: false } };
  const playlist = await getShared(id);
  if (!playlist || playlist.visibility !== 'public')
    return { title: 'Playlist', robots: { index: false, follow: false } };
  return {
    title: `Listen to ${playlist.name} playlist`,
    description: `Listen to ${playlist.name} on ListenGeet. Explore its song list, discover artists, and find music to play or share with friends.`,
    alternates: {
      canonical: `/playlist/${encodeURIComponent(id)}`,
      languages: {
        en: `/playlist/${encodeURIComponent(id)}`,
        'x-default': `/playlist/${encodeURIComponent(id)}`,
      },
    },
    openGraph: {
      title: `Listen to ${playlist.name} playlist`,
      description: `Listen to ${playlist.name} on ListenGeet. Explore its song list, discover artists, and find music to play or share with friends.`,
      url: `https://listengeet.com/playlist/${encodeURIComponent(id)}`,
      siteName: 'ListenGeet',
      type: 'website',
      images: [`/playlist/${encodeURIComponent(id)}/opengraph-image`],
    },
    twitter: {
      card: 'summary_large_image',
      title: `Listen to ${playlist.name} playlist`,
      description: `Listen to ${playlist.name} on ListenGeet. Explore its song list, discover artists, and find music to play or share with friends.`,
      images: [`/playlist/${encodeURIComponent(id)}/opengraph-image`],
    },
    robots:
      playlist.visibility === 'public'
        ? { index: true, follow: true }
        : { index: false, follow: true },
  };
}

export default async function PlaylistPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ edit?: string }>;
}) {
  const { id } = await params;
  if ((await searchParams).edit === '1') return <OwnerPlaylistPage />;
  const playlist = await getShared(id);
  if (!playlist) return <OwnerPlaylistPage />;
  const url = `https://listengeet.com/playlist/${encodeURIComponent(id)}`;
  const ownerName = playlist.owner?.displayName || playlist.owner?.username || null;
  return (
    <main className="page playlist-page">
      {playlist.visibility === 'public' ? (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'MusicPlaylist',
            '@id': url,
            name: playlist.name,
            numTracks: playlist.tracks.length,
            url,
            track: playlist.tracks.map((track) => ({
              '@type': 'MusicRecording',
              '@id': `https://listengeet.com${songPath(track)}`,
              name: track.title,
              byArtist: trackArtistsStructuredData(track),
              url: `https://listengeet.com${songPath(track)}`,
            })),
          }}
        />
      ) : null}
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://listengeet.com' },
            { '@type': 'ListItem', position: 2, name: playlist.name, item: url },
          ],
        }}
      />
      <nav className="seo-breadcrumbs" aria-label="Breadcrumb">
        <ol>
          <li>
            <Link href="/">Home</Link>
          </li>
          <li aria-current="page">{playlist.name}</li>
        </ol>
      </nav>
      <header className="playlist-banner">
        <div className="playlist-banner-art" aria-hidden="true">
          {(playlist.tracks.length ? playlist.tracks.slice(0, 4) : [null]).map((track, index) => (
            <Image
              key={track?.id ?? `fallback-${index}`}
              src={cdnAsset(track?.coverUrl ?? '/illustrations/cover-fallback.svg')}
              alt=""
              width={180}
              height={180}
              unoptimized
            />
          ))}
        </div>
        <div className="playlist-banner-copy">
          <span>PLAYLIST</span>
          <h1>{playlist.name}</h1>
          <p>
            {ownerName ? `By ${ownerName} · ` : ''}
            {playlist.tracks.length} songs
          </p>
          <Link className="btn btn-secondary" href={`/playlist/${encodeURIComponent(id)}?edit=1`}>
            Edit playlist
          </Link>
        </div>
      </header>
      <TrackRows tracks={playlist.tracks} source={playlist.name} />
    </main>
  );
}
