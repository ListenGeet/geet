import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { cdnAsset } from '@/lib/cdn';
import { artistPath } from '@/lib/seo-routes';
import { getPublicCatalogue } from '@/lib/public-catalogue';
import { JsonLd } from '@/components/seo/JsonLd';
import { catalogueStructuredData } from '@/lib/seo-structured-data';

type AlbumCard = {
  id: string;
  slug: string;
  title: string;
  artistId: string;
  artist: string;
  coverUrl: string;
};

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Albums',
  description: 'Browse albums and discover music by artists on ListenGeet.',
  alternates: { canonical: '/albums' },
};

export default async function AlbumsPage() {
  const { items } = await getPublicCatalogue<{ items: AlbumCard[] }>('/api/albums?limit=100');
  return (
    <>
      <JsonLd
        data={catalogueStructuredData(
          '/albums',
          'Albums',
          'Browse album releases and explore the artists behind them.',
          items.map((album) => ({
            type: 'MusicAlbum',
            name: album.title,
            url: `/album/${album.slug}`,
          })),
        )}
      />
      <main className="public-page seo-catalogue-page">
        <nav className="seo-breadcrumbs" aria-label="Breadcrumb">
          <ol>
            <li>
              <Link href="/">Home</Link>
            </li>
            <li aria-current="page">Albums</li>
          </ol>
        </nav>
        <h1>Albums</h1>
        <p>Browse album releases and explore the artists behind them.</p>
        {items.length ? (
          <ul className="seo-entity-grid">
            {items.map((album) => (
              <li key={album.id}>
                <Link href={`/album/${album.slug}`}>
                  <Image
                    src={cdnAsset(album.coverUrl ?? '/illustrations/cover-fallback.svg')}
                    alt={`${album.title} cover`}
                    width={160}
                    height={160}
                    unoptimized
                  />
                  <strong>{album.title}</strong>
                </Link>
                <Link
                  className="seo-entity-credit"
                  href={artistPath({ id: album.artistId, name: album.artist })}
                >
                  {album.artist}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p>There are no albums to show yet.</p>
        )}
      </main>
    </>
  );
}
