import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { cdnAsset } from '@/lib/cdn';
import { JsonLd } from '@/components/seo/JsonLd';
import { getPublicCatalogue } from '@/lib/public-catalogue';
import { catalogueStructuredData } from '@/lib/seo-structured-data';

type ArtistCard = { id: string; slug: string; name: string; coverUrl: string };

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Artists',
  description: 'Browse artists and explore their songs on ListenGeet.',
  alternates: { canonical: '/artists' },
};

export default async function ArtistsPage() {
  const { items } = await getPublicCatalogue<{ items: ArtistCard[] }>('/api/artists?limit=100');
  return (
    <>
      <JsonLd
        data={catalogueStructuredData(
          '/artists',
          'Artists',
          'Browse artists and discover their songs.',
          items.map((artist) => ({
            type: 'MusicGroup',
            name: artist.name,
            url: `/artist/${artist.slug}`,
          })),
        )}
      />
      <main className="public-page seo-catalogue-page">
        <nav className="seo-breadcrumbs" aria-label="Breadcrumb">
          <ol>
            <li>
              <Link href="/">Home</Link>
            </li>
            <li aria-current="page">Artists</li>
          </ol>
        </nav>
        <h1>Artists</h1>
        <p>Browse artists and discover their songs.</p>
        {items.length ? (
          <ul className="seo-entity-grid">
            {items.map((artist) => (
              <li key={artist.id}>
                <Link href={`/artist/${artist.slug}`}>
                  <Image
                    src={cdnAsset(artist.coverUrl ?? '/illustrations/cover-fallback.svg')}
                    alt=""
                    width={120}
                    height={120}
                    unoptimized
                  />
                  <span>{artist.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p>There are no artists to show yet.</p>
        )}
      </main>
    </>
  );
}
