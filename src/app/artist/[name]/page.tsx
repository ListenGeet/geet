'use client';
import { use, useMemo } from 'react';
import Link from 'next/link';
import { ArrowLeft, Shuffle } from 'lucide-react';
import { useApp } from '@/lib/app';
import { artistTracks } from '@/lib/hooks';
import { useQuery } from '@/lib/query';
import { usePlayer } from '@/lib/player';
import { TrackList } from '@/components/TrackList';
import { Cover, Empty, Hero, PlayFab, Spinner } from '@/components/ui';

/** Everything by one artist. Opening an artist shows their songs first; nothing starts playing on its own. */
export default function ArtistPage({ params }: { params: Promise<{ name: string }> }) {
  const { name: raw } = use(params);
  const name = useMemo(() => {
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }, [raw]);
  const { ready } = useApp();
  const p = usePlayer();
  const res = useQuery(`artist:${name.trim().toLowerCase()}`, () => artistTracks(name), {
    staleMs: 2 * 60_000,
    enabled: ready,
  });
  const list = res.data ?? [];
  const lead = list.find((t) => t.cover_path) ?? list[0];

  return (
    <div>
      <Hero id={name}>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 min-h-12 text-sm font-semibold text-white/80 hover:text-white"
        >
          <ArrowLeft size={16} />
          Home
        </Link>
        <header className="flex items-end gap-5 mb-7">
          {lead && (
            <div className="size-32 sm:size-48 shrink-0 overflow-hidden rounded-full shadow-[0_8px_40px_rgba(0,0,0,.5)]">
              <Cover id={lead.id} has={!!lead.cover_path} size={192} className="!w-full !h-full" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-widest text-white/70 mb-1 font-bold">Artist</p>
            <h1 className="text-3xl md:text-6xl break-words">{name}</h1>
            {!res.loading && !res.error && (
              <p className="text-white/70 text-sm mt-2 font-medium">
                {list.length} {list.length === 1 ? 'song' : 'songs'}
              </p>
            )}
          </div>
        </header>
      </Hero>
      {list.length > 0 && (
        <div className="flex items-center gap-3 mb-5">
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
      )}
      {res.loading ? (
        <Spinner />
      ) : res.error ? (
        <Empty
          title="Couldn’t load this artist"
          hint={res.error}
          action={
            <button className="btn btn-ghost" onClick={res.reload}>
              Try again
            </button>
          }
        />
      ) : !list.length ? (
        <Empty
          title="No songs found"
          hint={`We couldn’t find any songs by ${name}.`}
          action={
            <Link className="btn btn-ghost" href="/search">
              Search
            </Link>
          }
        />
      ) : (
        <TrackList tracks={list} />
      )}
    </div>
  );
}
