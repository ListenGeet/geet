'use client';
import { Heart, Play, Shuffle } from 'lucide-react';
import { useApp } from '@/lib/app';
import { useQuery } from '@/lib/query';
import { favouriteTracks } from '@/lib/library';
import { usePlayer } from '@/lib/player';
import { TrackList } from './TrackList';
import { Empty, Spinner } from './ui';

/** Songs you tapped the heart on, newest first. */
export default function FavouritesPanel() {
  const { sb, uid, ready } = useApp(); const p = usePlayer();
  // Cached per user; tapping a heart invalidates `favs:` (see lib/favs.tsx), so this refetches only when the list really changed.
  const res = useQuery(uid ? `favs:${uid}` : null, () => favouriteTracks(sb, uid!), { staleMs: 5 * 60_000, enabled: ready });
  const list = res.data ?? [];
  if (res.loading && !res.data) return <Spinner />;
  if (res.error) return <Empty title="Couldn’t load favourites" hint={res.error} action={<button className="btn btn-ghost" onClick={res.reload}>Try again</button>} />;
  if (!list.length) return <Empty title="No favourites yet" hint="Tap the heart on any song and it will be kept here." action={<span className="inline-flex items-center gap-1.5 text-dim text-sm"><Heart size={15} />Tap the heart on a song</span>} />;
  return (
    <div>
      <div className="flex gap-2 mb-4"><button className="btn btn-primary" onClick={() => p.play(list, 0)}><Play size={16} fill="currentColor" />Play all</button><button className="btn btn-ghost" onClick={() => p.play([...list].sort(() => Math.random() - 0.5), 0)}><Shuffle size={16} />Shuffle</button></div>
      <TrackList tracks={list} />
    </div>
  );
}
