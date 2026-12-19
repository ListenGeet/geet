import Image from 'next/image';
import Link from 'next/link';
import type { Track } from '@/components/player/types';
import { cdnAsset } from '@/lib/cdn';
import { songPath } from '@/lib/seo-routes';

export function RelatedSongs({ tracks }: { tracks: Track[] }) {
  const linkedTracks = tracks.filter((track) => track.publicId);
  if (!linkedTracks.length) return null;

  return (
    <section className="related-songs" aria-labelledby="related-songs-heading">
      <h2 id="related-songs-heading">More from this album and artist</h2>
      <ul className="seo-cover-list">
        {linkedTracks.map((track) => (
          <li key={track.id}>
            <Link href={songPath(track)}>
              <Image
                src={cdnAsset(track.coverUrl ?? '/illustrations/cover-fallback.svg')}
                alt=""
                width={48}
                height={48}
                unoptimized
              />
              <span>
                {track.title} by {track.artist}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
