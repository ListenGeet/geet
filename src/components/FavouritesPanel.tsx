'use client';
import { PlayFab } from '@/components/ui';
import { Heart, Play, Shuffle } from 'lucide-react';
import { useApp } from '@/lib/app';
import { useQuery } from '@/lib/query';
import { favouriteTracks } from '@/lib/library';
import { usePlayer } from '@/lib/player';
import { TrackList } from './TrackList';
import { Empty, Spinner } from './ui';

/** Songs you tapped the heart on, newest first. */
export default function FavouritesPanel() {
  const { sb, uid, ready } = useApp();
  const p = usePlayer();
  // Cached per user; tapping a heart invalidates `favs:` (see lib/favs.tsx), so this refetches only when the list really changed.
  const res = useQuery(uid ? `favs:${uid}` : null, () => favouriteTracks(sb, uid!), {
    staleMs: 5 * 60_000,
    enabled: ready,
  });
  const list = res.data ?? [];
  if (res.loading && !res.data) return <Spinner />;
  if (res.error)
    return (
      <Empty
        title="Couldn’t load favourites"
        hint={res.error}
        action={
          <button className="btn btn-ghost" onClick={res.reload}>
            Try again
          </button>
        }
      />
    );
  if (!list.length)
    return (
      <Empty
        title="No favourites yet"
        hint="Tap the heart on any song and it will be kept here."
        action={
          <a className="btn btn-primary" href="/search">
            Find songs
          </a>
        }
      />
    );
  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <PlayFab label="Play all" onClick={() => p.play(list, 0)} />
        <button
          className="btn btn-ghost"
          onClick={() =>
            p.play(
              [...list].sort(() => Math.random() - 0.5),
              0,
            )
          }
        >
          <Shuffle size={16} />
          Shuffle
        </button>
      </div>
      <TrackList tracks={list} />
    </div>
  );
}
