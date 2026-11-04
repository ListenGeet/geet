'use client';
import { use, useMemo } from 'react';
import Link from 'next/link';
import { ArrowLeft, Play, Shuffle } from 'lucide-react';
import { useApp } from '@/lib/app';
import { artistTracks } from '@/lib/hooks';
import { useQuery } from '@/lib/query';
import { usePlayer } from '@/lib/player';
import { TrackList } from '@/components/TrackList';
import { Cover, Empty, Spinner } from '@/components/ui';

/** Everything by one artist. Opening an artist shows their songs first; nothing starts playing on its own. */
export default function ArtistPage({ params }: { params: Promise<{ name: string }> }) {
  const { name: raw } = use(params);
  const name = useMemo(() => { try { return decodeURIComponent(raw); } catch { return raw; } }, [raw]);
  const { ready } = useApp();
  const p = usePlayer();
  const res = useQuery(`artist:${name.trim().toLowerCase()}`, () => artistTracks(name), { staleMs: 2 * 60_000, enabled: ready });
  const list = res.data ?? [];
  const lead = list.find((t) => t.cover_path) ?? list[0];

  return (
    <div>
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-dim hover:text-mist mb-5"><ArrowLeft size={16} />Home</Link>
      <header className="flex items-end gap-5 mb-7">
        {lead && <div className="size-28 sm:size-36 shrink-0 overflow-hidden rounded-full ring-1 ring-white/10 shadow-lift"><Cover id={lead.id} has={!!lead.cover_path} size={144} className="!w-full !h-full" /></div>}
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-widest text-dim mb-1">Artist</p>
          <h1 className="text-4xl md:text-6xl break-words">{name}</h1>
          {!res.loading && !res.error && <p className="text-dim text-sm mt-2">{list.length} {list.length === 1 ? 'song' : 'songs'}</p>}
        </div>
      </header>
      {list.length > 0 && (
        <div className="flex gap-2 mb-5">
          <button className="btn btn-primary" onClick={() => p.play(list, 0)}><Play size={16} fill="currentColor" />Play all</button>
          <button className="btn btn-ghost" onClick={() => p.play([...list].sort(() => Math.random() - 0.5), 0)}><Shuffle size={16} />Shuffle</button>
        </div>
      )}
      {res.loading ? <Spinner /> : res.error ? <Empty title="Couldn’t load this artist" hint={res.error} action={<button className="btn btn-ghost" onClick={res.reload}>Try again</button>} /> :
        !list.length ? <Empty title="No songs found" hint={`We couldn’t find any songs by ${name}.`} action={<Link className="btn btn-ghost" href="/search">Search</Link>} /> :
        <TrackList tracks={list} />}
    </div>
  );
}
