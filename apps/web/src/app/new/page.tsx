import type { Metadata } from 'next';
import { TrackCollectionPage } from '@/app/catalogue/TrackCollectionPage';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'New songs',
  description: 'Listen to the latest songs added to ListenGeet and discover new music.',
  alternates: { canonical: '/new' },
};

export default function NewSongsPage() {
  return (
    <TrackCollectionPage
      sort="new"
      title="New songs"
      description="The latest songs added to ListenGeet."
    />
  );
}
