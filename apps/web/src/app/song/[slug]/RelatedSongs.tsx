import Link from 'next/link';
import type { Track } from '@/components/player/types';
import { songPath } from '@/lib/seo-routes';

export function RelatedSongs({ tracks }: { tracks: Track[] }) {
  const linkedTracks = tracks.filter((track) => track.publicId);
  if (!linkedTracks.length) return null;

  return (
    <section className="related-songs" aria-labelledby="related-songs-heading">
      <h2 id="related-songs-heading">More from this album and artist</h2>
      <ul>
        {linkedTracks.map((track) => (
          <li key={track.id}>
            <Link href={songPath(track)}>
              {track.title} by {track.artist}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
