'use client';

import { cdnAsset } from '@/lib/cdn';
import { Play } from '@phosphor-icons/react';
import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { useMe } from '@/components/auth/MeProvider';
import { Icon } from '@/components/Icon';
import { usePlayer } from '@/components/player/PlayerProvider';
import {
  ArtistCards,
  CoverCard,
  EmptyState,
  LoadingRows,
  Section,
  TrackRows,
} from '@/components/catalogue/CatalogueComponents';
import type { Track } from '@/components/player/types';
import { callApi } from '@/lib/api';
import { useLocale } from '@/lib/locale';
import PromoBanner from '@/components/catalogue/PromoBanner';

export type HomeData = {
  newTracks: Track[];
  popular: Track[];
  artists: { artist: string; artistKey: string; artistId: string; plays: number }[];
  promos?: {
    id: string;
    kicker: string;
    title: string;
    buttonLabel: string;
    imageUrl: string;
    link: string;
  }[];
  personalized?: boolean;
  jumpBack?: Track[];
  dailyMixes?: { id: string; name: string; tracks: Track[] }[];
  artistsYouLike?: {
    artist: string;
    artistKey: string;
    artistId: string;
    coverUrl: string;
  }[];
};

function getMemberGreeting(hour: number, name: string) {
  const period = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  return `${period}, ${name}`;
}

export default function HomePage({ initialData }: { initialData: HomeData | null }) {
  const { status, api, me } = useMe();
  const { t } = useLocale();
  const player = usePlayer();
  const [greeting, setGreeting] = useState('Free music to discover and share with friends');
  const [data, setData] = useState<HomeData | null>(initialData);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(initialData === null);
  const [reload, setReload] = useState(0);
  const [discoverTracks, setDiscoverTracks] = useState<Track[]>([]);
  const [discoverLoading, setDiscoverLoading] = useState(true);
  const [discoverError, setDiscoverError] = useState(false);
  const [discoverReload, setDiscoverReload] = useState(0);
  useEffect(() => {
    const hour = new Date().getHours();
    if (me) {
      const name = me.displayName?.trim().split(/\s+/)[0] || me.username?.trim() || 'friend';
      setGreeting(getMemberGreeting(hour, name));
      return;
    }

    setGreeting('Free music to discover and share with friends');
  }, [me, status]);
  useEffect(() => {
    if (status === 'loading') return;
    let active = true;
    const query = new URLSearchParams({ sort: 'random', limit: '10' });
    setDiscoverLoading(true);
    setDiscoverError(false);
    const path = `/api/tracks?${query.toString()}`;
    (status === 'ready' ? api<{ items: Track[] }>(path) : callApi<{ items: Track[] }>(path))
      .then(({ items }) => {
        if (active) setDiscoverTracks(items);
      })
      .catch(() => {
        if (active) setDiscoverError(true);
      })
      .finally(() => {
        if (active) setDiscoverLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api, discoverReload, status]);
  useEffect(() => {
    if (status === 'loading') return;
    if (initialData && reload === 0) return;
    let active = true;
    setLoading(true);
    setError(false);
    (status === 'ready' ? api<HomeData>('/api/home') : callApi<HomeData>('/api/home'))
      .then((result) => {
        if (active) setData(result);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api, initialData, reload, status]);
  return (
    <main className="home-page">
      <h1 className="home-seo-title">{greeting}</h1>
      {status === 'guest' ? (
        <div className="guest-strip">
          <p>{t('previewStrip')}</p>
          <Link href="/sign-in">{t('signIn')}</Link>
        </div>
      ) : null}
      {!loading && !error && data?.promos?.length ? <PromoBanner promos={data.promos} /> : null}
      <Section title={t('discover')}>
        {discoverLoading ? (
          <LoadingRows />
        ) : discoverError ? (
          <div role="status" className="empty-state">
            <p>Couldn't load this. Check your connection and try again.</p>
            <button
              className="btn btn-secondary"
              onClick={() => setDiscoverReload((value) => value + 1)}
            >
              {t('tryAgain')}
            </button>
          </div>
        ) : discoverTracks.length ? (
          <div className="cover-cards">
            {discoverTracks.map((track) => (
              <CoverCard key={track.id} track={track} list={discoverTracks} source="Discover" />
            ))}
          </div>
        ) : (
          <p>{t('songsSoon')}</p>
        )}
      </Section>
      {loading ? (
        <>
          <Section title={t('newOnGeet')}>
            <LoadingRows />
          </Section>
          <Section title={t('popularWeek')}>
            <LoadingRows />
          </Section>
        </>
      ) : error ? (
        <EmptyState
          title="Couldn't load this"
          sentence="Check your connection and try again."
          image={cdnAsset('/illustrations/error.svg')}
          action={
            <button className="btn btn-secondary" onClick={() => setReload((value) => value + 1)}>
              {t('tryAgain')}
            </button>
          }
        />
      ) : !data?.newTracks.length ? (
        <EmptyState title={t('nothing')} sentence={t('songsSoon')} />
      ) : (
        <>
          {data.personalized && data.jumpBack?.length ? (
            <Section title="Jump back in">
              <TrackRows tracks={data.jumpBack} source="Jump back in" />
            </Section>
          ) : null}
          {data.personalized && data.dailyMixes?.length ? (
            <Section title="Made for you">
              <div className="cover-cards">
                {data.dailyMixes.map((mix) => (
                  <div className="cover-card daily-mix-card" key={mix.id}>
                    <span className="cover-card-image">
                      <Link
                        href={`/playlist/${mix.id}`}
                        aria-label={`Open ${mix.name}`}
                        tabIndex={-1}
                      >
                        <Image
                          src={cdnAsset(
                            mix.tracks[0]?.coverUrl ?? '/illustrations/cover-fallback.svg',
                          )}
                          alt=""
                          width={180}
                          height={180}
                          unoptimized
                        />
                      </Link>
                      <button
                        type="button"
                        className="cover-card-play"
                        aria-label={`Play ${mix.name}`}
                        disabled={!mix.tracks.length}
                        onClick={() => {
                          const first = mix.tracks[0];
                          if (first) void player.playTrack(first, mix.tracks, mix.name);
                        }}
                      >
                        <Icon icon={Play} size={22} />
                      </button>
                    </span>
                    <Link className="daily-mix-link" href={`/playlist/${mix.id}`}>
                      <strong>{mix.name}</strong>
                      <small>{mix.tracks.length} songs</small>
                    </Link>
                  </div>
                ))}
              </div>
            </Section>
          ) : null}
          {data.personalized && data.artistsYouLike?.length ? (
            <Section title="Artists you like">
              <ArtistCards artists={data.artistsYouLike} />
            </Section>
          ) : null}
          <Section title={t('newOnGeet')} more="/new">
            <div className="cover-cards">
              {data.newTracks.map((track, index) => (
                <CoverCard
                  key={track.id}
                  track={track}
                  list={data.newTracks}
                  priority={index === 0 && !data.promos?.length}
                />
              ))}
            </div>
          </Section>
          {data.popular.length ? (
            <Section title={t('popularWeek')} more="/popular">
              <TrackRows tracks={data.popular} ranked source="Home" />
            </Section>
          ) : null}
          {data.artists.length ? (
            <Section title={t('popularArtists')} more="/artists">
              <ArtistCards artists={data.artists} />
            </Section>
          ) : null}
        </>
      )}
    </main>
  );
}
