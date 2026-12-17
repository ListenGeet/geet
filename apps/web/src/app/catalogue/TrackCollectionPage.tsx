import Link from 'next/link';
import type { Track } from '@/components/player/types';
import { TrackRows } from '@/components/catalogue/CatalogueComponents';
import { JsonLd } from '@/components/seo/JsonLd';
import { getPublicCatalogue } from '@/lib/public-catalogue';
import { songPath } from '@/lib/seo-routes';
import { catalogueStructuredData } from '@/lib/seo-structured-data';

export async function TrackCollectionPage({
  sort,
  title,
  description,
}: {
  sort: 'new' | 'popular';
  title: string;
  description: string;
}) {
  const { items } = await getPublicCatalogue<{ items: Track[] }>(
    `/api/tracks?sort=${sort}&limit=100`,
  );
  return (
    <>
      <JsonLd
        data={catalogueStructuredData(
          `/${sort}`,
          title,
          description,
          items
            .filter((track) => track.publicId)
            .map((track) => ({
              type: 'MusicRecording',
              name: track.title,
              url: songPath(track),
            })),
        )}
      />
      <main className="public-page seo-catalogue-page">
        <nav className="seo-breadcrumbs" aria-label="Breadcrumb">
          <ol>
            <li>
              <Link href="/">Home</Link>
            </li>
            <li aria-current="page">{title}</li>
          </ol>
        </nav>
        <h1>{title}</h1>
        <p>{description}</p>
        {items.length ? (
          <TrackRows tracks={items} source={title} />
        ) : (
          <p>There are no songs to show yet.</p>
        )}
      </main>
    </>
  );
}
