'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Play, Pause, Shuffle, Sparkles } from 'lucide-react';
import { SignUpButton } from '@clerk/nextjs';
import { useApp } from '@/lib/app';
import { useNewest, usePopular, useArtists, type ArtistInfo } from '@/lib/hooks';
import { useQuery } from '@/lib/query';
import { historyRows, recentTracks } from '@/lib/library';
import { homeRecs, reasonLabel } from '@/features/home/recsCache';
import { usePlayer } from '@/lib/player';
import { Bars, Cover, Empty, Shelf } from '@/components/ui';
import type { HomeRecs, Promo, Rec, Track } from '@/lib/types';

const shuffled = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

/** A square song card. Tapping it plays the song and opens the song window. */
function SongCard({
  track,
  list,
  i,
  why,
  eager = false,
}: {
  track: Track;
  list: Track[];
  i: number;
  why?: string | null;
  eager?: boolean;
}) {
  const p = usePlayer();
  const active = p.current?.id === track.id;
  return (
    <li className="w-40 shrink-0 snap-start">
      <button
        className="group w-full text-left"
        onClick={() => {
          if (!active) p.play(list, i);
          p.openPlayer();
        }}
      >
        <span className="sr-only">Play </span>
        <span
          className={`relative mb-2 block overflow-hidden rounded-lg ring-1 transition group-hover:ring-white/30 ${active ? 'ring-accent' : 'ring-white/10'}`}
        >
          <Cover
            id={track.id}
            has={!!track.cover_path}
            size={160}
            eager={eager}
            className="!w-full !h-auto !aspect-square transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <span
            className={`absolute bottom-2 right-2 grid size-12 place-items-center rounded-full bg-accent text-black shadow-glow transition md:translate-y-1 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 group-focus-visible:opacity-100 ${active ? '!opacity-100 !translate-y-0' : ''}`}
          >
            {active && p.playing ? (
              <Pause size={17} fill="currentColor" />
            ) : (
              <Play size={17} fill="currentColor" className="ml-0.5" />
            )}
          </span>
        </span>
        <span className={`flex items-center gap-1.5 text-sm font-semibold ${active ? 'text-accent2' : ''}`}>
          {active && p.playing && <Bars />}
          <span className="truncate" title={track.title}>
            {track.title}
          </span>
        </span>
        <span className="block truncate text-sm text-dim" title={track.artist}>
          {track.artist}
        </span>
        {why && (
          <span className="block truncate text-xs text-accent/80" title={why}>
            {why}
          </span>
        )}
      </button>
    </li>
  );
}

/** Opens the artist's own page with all their songs. Nothing starts playing until a song is chosen. */
function ArtistCard({ artist }: { artist: ArtistInfo }) {
  return (
    <li className="w-28 shrink-0 snap-start">
      <Link
        href={`/artist/${encodeURIComponent(artist.name)}`}
        className="group flex w-full flex-col items-center text-center"
      >
        <span className="relative mb-2 block size-20 overflow-hidden rounded-full ring-1 ring-white/10 transition group-hover:ring-white/30">
          <Cover id={artist.coverId} has={artist.hasCover} size={80} className="!w-full !h-full" />
        </span>
        <span className="w-full truncate text-sm font-semibold" title={artist.name}>
          {artist.name}
        </span>
        <span className="text-xs text-dim">
          {artist.count} {artist.count === 1 ? 'song' : 'songs'}
        </span>
      </Link>
    </li>
  );
}

/** Today's Daily Mix: a normal playlist, rebuilt once a day. The card plays it; the title opens it. */
function DailyMixCard({ mix }: { mix: NonNullable<HomeRecs['dailyMix']> }) {
  const p = usePlayer();
  const first = mix.tracks[0];
  const active = !!p.current && mix.tracks.some((t) => t.id === p.current!.id);
  const covers = mix.tracks.slice(0, 4);
  return (
    <div className="relative mb-9 flex max-w-xl items-center gap-4 overflow-hidden rounded-lg bg-plum2/70 p-3 pr-5 transition hover:bg-plum2">
      <Link href={`/playlists/${mix.id}`} className="flex min-w-0 flex-1 items-center gap-4">
        <span className="grid size-[72px] shrink-0 grid-cols-2 overflow-hidden rounded-lg ring-1 ring-white/10">
          {covers.map((t) => (
            <Cover
              key={t.id}
              id={t.id}
              has={!!t.cover_path}
              size={36}
              className="!w-full !h-full !rounded-none"
            />
          ))}
        </span>
        <span className="min-w-0">
          <span className="mb-0.5 flex items-center gap-1 text-[11px] uppercase tracking-widest text-accent/90">
            <Sparkles size={12} />
            Made for you · today
          </span>
          <span className="block truncate font-semibold">{mix.name}</span>
          <span className="block truncate text-sm text-dim">
            {mix.tracks.length} songs ·{' '}
            {[...new Set(mix.tracks.slice(0, 6).map((t) => t.artist))].slice(0, 3).join(', ')}
          </span>
        </span>
      </Link>
      <button
        onClick={() => {
          if (first) {
            p.play(mix.tracks, 0);
            p.openPlayer();
          }
        }}
        aria-label={`Play ${mix.name}`}
        className="grid size-14 shrink-0 place-items-center rounded-full bg-accent text-black shadow-glow transition hover:bg-accent2"
      >
        {active && p.playing ? (
          <Pause size={19} fill="currentColor" />
        ) : (
          <Play size={19} fill="currentColor" className="ml-0.5" />
        )}
      </button>
    </div>
  );
}

/** A shelf of recommended songs, each with a one-line reason. */
function RecShelf({ title, tracks, eager = false }: { title: string; tracks: Rec[]; eager?: boolean }) {
  const p = usePlayer();
  return (
    <Shelf
      title={title}
      action={
        <button className="btn btn-ghost" onClick={() => p.play(tracks, 0)}>
          <Play size={16} fill="currentColor" />
          Play
        </button>
      }
    >
      {tracks.map((t, i) => (
        <SongCard key={t.id} track={t} list={tracks} i={i} why={reasonLabel(t)} eager={eager && i < 4} />
      ))}
    </Shelf>
  );
}

function greeting(h: number) {
  return h < 5
    ? 'Still up'
    : h < 12
      ? 'Good morning'
      : h < 17
        ? 'Good afternoon'
        : h < 22
          ? 'Good evening'
          : 'Late night';
}

/** Picks up where the listener left off: one tap resumes the last song. */
function Continue({ track, list }: { track: Track; list: Track[] }) {
  const p = usePlayer();
  const active = p.current?.id === track.id;
  return (
    <button
      onClick={() => {
        if (!active) p.play(list, 0);
        p.openPlayer();
      }}
      className="group relative flex w-full items-center gap-4 overflow-hidden rounded-lg bg-plum2/70 p-3 pr-5 text-left transition hover:bg-plum2 mb-9 max-w-xl"
    >
      <Cover id={track.id} has={!!track.cover_path} size={72} />
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] uppercase tracking-widest text-accent/90 mb-0.5">
          {active && p.playing ? 'Now playing' : 'Continue listening'}
        </span>
        <span className="block truncate font-semibold">{track.title}</span>
        <span className="block truncate text-sm text-dim">{track.artist}</span>
      </span>
      <span className="grid size-14 shrink-0 place-items-center rounded-full bg-accent text-black shadow-glow transition group-hover:bg-accent2">
        {active && p.playing ? (
          <Pause size={19} fill="currentColor" />
        ) : (
          <Play size={19} fill="currentColor" className="ml-0.5" />
        )}
      </span>
    </button>
  );
}

export default function Home() {
  const { sb, uid, ready, signedIn, me, cfg } = useApp();
  const p = usePlayer();
  const [hello, setHello] = useState('Hi');
  useEffect(() => {
    setHello(greeting(new Date().getHours()));
  }, []);
  // Every list below goes through the UI cache (lib/query.ts): shown at once if already loaded, refreshed in the background only when stale.
  const tracks = useNewest(true, signedIn ? 60 : 30);
  const popular = usePopular(true, signedIn ? 60 : 30);
  const promos = useQuery(
    `cat:promos:${signedIn ? 1 : 0}`,
    async () =>
      ((
        await sb
          .from('promos')
          .select('*')
          .eq('active', true)
          .order('starts_at', { ascending: false })
          .limit(5)
      ).data as Promo[]) ?? [],
    { staleMs: 5 * 60_000, persist: true },
  );
  const list = tracks.data ?? [];
  const popularList = popular.data ?? [];
  const artistsRes = useArtists(true);
  const history = useQuery(
    uid && signedIn ? `history:home:${uid}` : null,
    async () => recentTracks(await historyRows(sb, uid!, 60), 12),
    { staleMs: 60_000, enabled: ready },
  );
  const recs = useQuery(uid && signedIn ? `recs:${uid}` : null, () => homeRecs(uid!), {
    staleMs: 5 * 60_000,
    enabled: ready,
  });
  const allArtists = artistsRes.data ?? [];
  const mine = (me?.favorite_artists ?? [])
    .map((n) => allArtists.find((a) => a.name.toLowerCase() === n.toLowerCase()))
    .filter((a): a is ArtistInfo => !!a);
  const last = history.data?.[0];
  // Only the first shelf on screen loads its first covers eagerly (they are the largest-contentful-paint candidates); everything else stays lazy.
  const hasMade = signedIn && !!recs.data?.madeForYou.length;
  const hasBecause = signedIn && !!recs.data?.because.length;
  const hasRecent = signedIn && !!history.data && history.data.length > 1;
  const eagerMade = hasMade;
  const eagerBecause = !hasMade && hasBecause;
  const eagerRecent = !hasMade && !hasBecause && hasRecent;
  const eagerSongs = !hasMade && !hasBecause && !hasRecent;
  return (
    <div>
      {ready && !signedIn && (
        <section className="relative overflow-hidden rounded-lg mb-10 px-6 py-10 md:px-12 md:py-16 bg-gradient-to-br from-accent/30 via-plum to-plum">
          <div className="relative max-w-lg">
            <h1 className="text-3xl md:text-6xl">Music Sounds Better Together</h1>
            <p className="mt-5 text-dim text-[15px] md:text-base leading-relaxed max-w-md">
              Tap any song for a {cfg.previewSeconds}-second preview. Sign up free for full songs, shared jams
              and chat with friends.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <SignUpButton mode="modal">
                <button className="btn btn-primary">Sign up free</button>
              </SignUpButton>
              {list.length > 0 && (
                <button
                  className="btn btn-ghost"
                  onClick={() => {
                    p.play(shuffled(list), 0);
                    p.openPlayer();
                  }}
                >
                  <Shuffle size={16} />
                  Try a preview
                </button>
              )}
            </div>
          </div>
        </section>
      )}
      {signedIn && (
        <h1 className="text-3xl md:text-4xl mb-6">
          {hello}
          {me?.display_name ? `, ${me.display_name.split(' ')[0]}` : ''}
        </h1>
      )}

      {signedIn &&
        (last && history.data ? (
          <Continue track={last} list={history.data} />
        ) : (
          history.loading &&
          !history.data && (
            <div className="mb-9 h-[96px] max-w-xl animate-pulse rounded-lg bg-white/[.04]" aria-hidden />
          )
        ))}

      {!!promos.data?.length && (
        <div className="flex gap-3 overflow-x-auto pb-3 mb-8 snap-x no-scrollbar" aria-label="Featured">
          {promos.data.map((pr) => (
            <a
              key={pr.id}
              href={pr.link_url || '#'}
              target={pr.link_url ? '_blank' : undefined}
              rel="noopener noreferrer sponsored"
              className="snap-start shrink-0 w-[85%] sm:w-80 rounded-lg overflow-hidden ring-1 ring-white/10 relative shadow-lift transition hover:ring-accent/40"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pr.image_url} alt={pr.title} className="w-full h-36 object-cover" />
              <span className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/85 to-transparent pt-8 px-4 pb-3 text-sm font-semibold">
                {pr.title}
              </span>
            </a>
          ))}
        </div>
      )}

      {signedIn &&
        (recs.data?.dailyMix ? (
          <DailyMixCard mix={recs.data.dailyMix} />
        ) : (
          recs.loading &&
          !recs.data && (
            <div className="mb-9 h-[96px] max-w-xl animate-pulse rounded-lg bg-white/[.04]" aria-hidden />
          )
        ))}
      {signedIn &&
        (recs.loading && !recs.data ? (
          <Shelf title="Made for you" loading />
        ) : (
          !!recs.data?.madeForYou.length && (
            <RecShelf title="Made for you" tracks={recs.data.madeForYou} eager={eagerMade} />
          )
        ))}
      {signedIn &&
        recs.data?.because.map((b, bi) => (
          <RecShelf
            key={b.seed.id}
            title={`Because you played ${b.seed.title}`}
            tracks={b.tracks}
            eager={eagerBecause && bi === 0}
          />
        ))}

      {signedIn &&
        (history.data && history.data.length > 1 ? (
          <Shelf title="Recently played">
            {history.data.map((t, i) => (
              <SongCard key={t.id} track={t} list={history.data!} i={i} eager={eagerRecent && i < 4} />
            ))}
          </Shelf>
        ) : (
          history.loading && !history.data && <Shelf title="Recently played" loading />
        ))}

      {mine.length > 0 && (
        <Shelf title="Your artists" round>
          {mine.map((a) => (
            <ArtistCard key={a.name} artist={a} />
          ))}
        </Shelf>
      )}

      {tracks.error ? (
        <section className="mb-10">
          <h2 className="font-display text-2xl md:text-[28px] mb-2" style={{ fontWeight: 700 }}>
            Songs
          </h2>
          <Empty
            title="Couldn’t load songs"
            hint={tracks.error}
            action={
              <button className="btn btn-ghost" onClick={tracks.reload}>
                Try again
              </button>
            }
          />
        </section>
      ) : !tracks.loading && list.length === 0 ? (
        <section className="mb-10">
          <h2 className="font-display text-2xl md:text-[28px] mb-2" style={{ fontWeight: 700 }}>
            Songs
          </h2>
          <Empty title="No songs yet" hint="Songs added by the Geet team will appear here." />
        </section>
      ) : (
        <Shelf
          title="Songs"
          loading={tracks.loading}
          action={
            list.length > 0 && (
              <span className="flex gap-2">
                <button className="btn btn-primary" onClick={() => p.play(list, 0)}>
                  <Play size={16} fill="currentColor" />
                  Play
                </button>
                <button className="btn btn-ghost" onClick={() => p.play(shuffled(list), 0)}>
                  <Shuffle size={16} />
                  Shuffle
                </button>
              </span>
            )
          }
        >
          {list.slice(0, 20).map((track, i) => (
            <SongCard key={track.id} track={track} list={list} i={i} eager={eagerSongs && i < 4} />
          ))}
        </Shelf>
      )}

      {!popular.error && (popular.loading || popularList.length > 0) && (
        <Shelf
          title="Popular songs"
          loading={popular.loading}
          action={
            popularList.length > 0 && (
              <button className="btn btn-ghost" onClick={() => p.play(popularList, 0)}>
                <Play size={16} fill="currentColor" />
                Play
              </button>
            )
          }
        >
          {popularList.slice(0, 20).map((track, i) => (
            <SongCard key={track.id} track={track} list={popularList} i={i} />
          ))}
        </Shelf>
      )}

      {!artistsRes.error && (artistsRes.loading || allArtists.length > 0) && (
        <Shelf title="Artists" loading={artistsRes.loading} round>
          {allArtists.slice(0, 24).map((a) => (
            <ArtistCard key={a.name} artist={a} />
          ))}
        </Shelf>
      )}
    </div>
  );
}
