import type { Metadata } from 'next';
import { TrackCollectionPage } from '@/app/catalogue/TrackCollectionPage';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Popular songs',
  description: 'Explore the songs listeners are playing most on ListenGeet.',
  alternates: { canonical: '/popular' },
};

export default function PopularSongsPage() {
  return (
    <TrackCollectionPage
      sort="popular"
      title="Popular songs"
      description="Songs with the most plays over the past seven days."
    />
  );
}
