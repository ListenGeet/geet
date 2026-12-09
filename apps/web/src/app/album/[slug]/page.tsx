import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/seo/JsonLd';
import type { Track } from '@/components/player/types';

type Album = { title: string; artist: string; tracks: Track[] };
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
  return {
    title: `${album.title} by ${album.artist} | Geet`,
    description: `Listen to ${album.title} by ${album.artist} on Geet.`,
    alternates: { canonical: `https://listengeet.com/album/${encodeURIComponent(slug)}` },
  };
}

export default async function AlbumPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const album = await getAlbum(slug);
  if (!album) notFound();
  const url = `https://listengeet.com/album/${encodeURIComponent(slug)}`;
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
            url: `https://listengeet.com/t/${encodeURIComponent(track.id)}`,
          })),
          url,
        }}
      />
      <nav className="seo-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link> / {album.title}
      </nav>
      <h1>{album.title}</h1>
      <p>
        Album by <Link href={`/artist/${encodeURIComponent(album.artist)}`}>{album.artist}</Link>
      </p>
      <ol>
        {album.tracks.map((track) => (
          <li key={track.id}>
            <Link href={`/t/${encodeURIComponent(track.id)}`}>{track.title}</Link>
          </li>
        ))}
      </ol>
    </main>
  );
}
