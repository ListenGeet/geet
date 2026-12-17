'use client';

import { cdnAsset } from '@/lib/cdn';
import { Play } from '@phosphor-icons/react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useMe } from '@/components/auth/MeProvider';
import { Icon } from '@/components/Icon';
import { usePlayer } from '@/components/player/PlayerProvider';
import type { Track } from '@/components/player/types';
import { callApi } from '@/lib/api';
import { albumPath, artistPath } from '@/lib/seo-routes';
import type { ReactNode } from 'react';

export function TrackSharePage({
  id,
  initialTrack,
  relatedSongs,
}: {
  id: string;
  initialTrack: Track | null;
  relatedSongs?: ReactNode;
}) {
  const { status } = useMe();
  const player = usePlayer();
  const [track, setTrack] = useState<Track | null>(initialTrack);
  const [gone, setGone] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (initialTrack) return;
    let active = true;
    callApi<{ track: Track }>(`/api/tracks/${id}`)
      .then((result) => {
        if (active) setTrack(result.track);
      })
      .catch((reason: unknown) => {
        if (active) {
          setGone(reason instanceof Error && 'status' in reason && reason.status === 410);
          setError(true);
        }
      });
    return () => {
      active = false;
    };
  }, [id, initialTrack]);
  if (!track)
    return (
      <main className="share-page public-page">
        {gone ? (
          <>
            <h1>This song isn't on ListenGeet anymore</h1>
            <Link className="btn btn-secondary" href="/search">
              Search
            </Link>
          </>
        ) : error ? (
          <>
            <h1>Couldn't load this</h1>
            <p>Check your connection and try again.</p>
          </>
        ) : (
          <p>Loading…</p>
        )}
      </main>
    );
  return (
    <main className="share-page public-page">
      <Image
        className="share-cover"
        src={cdnAsset(track.coverUrl ?? '/illustrations/cover-fallback.svg')}
        alt={`${track.album || track.title} cover`}
        width={320}
        height={320}
        unoptimized
        onError={(event) => {
          event.currentTarget.src = cdnAsset('/illustrations/cover-fallback.svg');
        }}
      />
      <h1>{track.title}</h1>
      <p className="share-entity-links">
        {track.artists?.[0] ? (
          <Link className="share-artist" href={artistPath(track.artists[0])}>
            {track.artist}
          </Link>
        ) : (
          <Link className="share-artist" href={`/artist/${encodeURIComponent(track.artist)}`}>
            {track.artist}
          </Link>
        )}
        {track.album && track.albumId ? (
          <>
            {' · '}
            <Link className="share-album" href={albumPath(track.album, track.albumId)}>
              {track.album}
            </Link>
          </>
        ) : null}
      </p>
      <div className="track-meta-chips">
        {track.language ? <span>{track.language}</span> : null}
        {track.genre ? <span>{track.genre}</span> : null}
      </div>
      <div className="share-actions">
        <button
          className="btn btn-primary"
          onClick={() => void player.playTrack(track, [track], 'Track share page')}
        >
          <Icon icon={Play} size={18} />
          {status === 'guest' ? 'Play 40-second preview' : 'Play'}
        </button>
        {status === 'guest' ? (
          <>
            <p>Sign in to hear the full song</p>
            <Link className="btn btn-secondary" href="/sign-in">
              Sign in
            </Link>
          </>
        ) : (
          <>
            <button className="btn btn-secondary" disabled title="Playlists arrive in Phase 4.">
              Add to playlist
            </button>
            <Link className="btn btn-secondary" href="/">
              Open in ListenGeet
            </Link>
          </>
        )}
      </div>
      <Link className="report-link" href={`/copyright?track=${encodeURIComponent(track.id)}`}>
        Report this song
      </Link>
      {relatedSongs}
    </main>
  );
}
