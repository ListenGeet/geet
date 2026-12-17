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

const languages = [
  { value: '', label: 'All' },
  { value: 'pa', label: 'ਪੰਜਾਬੀ' },
  { value: 'hi', label: 'हिन्दी' },
  { value: 'en', label: 'English' },
];

export default function HomePage({ initialData }: { initialData: HomeData | null }) {
  const { status, api } = useMe();
  const { t } = useLocale();
  const player = usePlayer();
  const [language, setLanguage] = useState('');
  const [filterSelected, setFilterSelected] = useState(false);
  const [languageReady, setLanguageReady] = useState(false);
  const [data, setData] = useState<HomeData | null>(initialData);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(initialData === null);
  const [reload, setReload] = useState(0);
  const [discoverTracks, setDiscoverTracks] = useState<Track[]>([]);
  const [discoverLoading, setDiscoverLoading] = useState(true);
  const [discoverError, setDiscoverError] = useState(false);
  const [discoverReload, setDiscoverReload] = useState(0);
  useEffect(() => {
    try {
      setLanguage(localStorage.getItem('geet-home-language') ?? '');
    } catch {
      setLanguage('');
    }
    setLanguageReady(true);
  }, []);
  useEffect(() => {
    if (!languageReady) return;
    try {
      localStorage.setItem('geet-home-language', language);
    } catch {
      /* storage can be unavailable */
    }
  }, [language, languageReady]);
  useEffect(() => {
    if (!languageReady || status === 'loading') return;
    let active = true;
    const query = new URLSearchParams({ sort: 'random', limit: '10' });
    if (language) query.set('language', language);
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
  }, [api, discoverReload, language, languageReady, status]);
  useEffect(() => {
    if (!languageReady || status === 'loading') return;
    if (initialData && language === '' && reload === 0 && !filterSelected) return;
    let active = true;
    setLoading(true);
    setError(false);
    (status === 'ready'
      ? api<HomeData>(`/api/home${language ? `?language=${encodeURIComponent(language)}` : ''}`)
      : callApi<HomeData>(`/api/home${language ? `?language=${encodeURIComponent(language)}` : ''}`)
    )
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
  }, [api, filterSelected, initialData, language, languageReady, reload, status]);
  return (
    <main className="home-page">
      <h1 className="home-seo-title">Free music to discover and share with friends</h1>
      {status === 'guest' ? (
        <div className="guest-strip">
          <p>{t('previewStrip')}</p>
          <Link href="/sign-in">{t('signIn')}</Link>
        </div>
      ) : null}
      <div className="language-filters" aria-label="Filter by language">
        {languages.map((item) => (
          <button
            key={item.value}
            className={`chip ${language === item.value ? 'chip-selected' : ''}`}
            aria-pressed={language === item.value}
            onClick={() => {
              setFilterSelected(true);
              setLanguage(item.value);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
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
      <section className="catalogue-section">
        <header>
          <h2>Make music? Be one of our first artists.</h2>
        </header>
        <ul>
          <li>Free</li>
          <li>No ads</li>
          <li>You keep your rights</li>
          <li>Credit on every song</li>
        </ul>
        <p>Uploads are opening soon.</p>
        <a
          className="btn btn-primary"
          href="mailto:hello@listengeet.com?subject=Artist%20on%20ListenGeet"
        >
          Get in touch
        </a>
      </section>
      <details className="catalogue-section home-discovery-copy">
        <summary className="home-discovery-summary">Read about ListenGeet</summary>
        <h2>A music home built around sharing</h2>
        <p>
          ListenGeet is a place to discover songs, follow artists, and share the music you love.
          Browse a growing catalogue of independent releases, find familiar favourites, and open a
          song page to see its artist, album, language, and genre. Every page is designed to make
          the path from discovery to listening simple. You can share a song with a friend, return to
          it later, or explore more music from the same artist.
        </p>
        <h3>Find music by mood, language, and artist</h3>
        <p>
          Music connects people across languages and places. ListenGeet helps listeners explore
          music from different scenes, with language and genre details that make new discoveries
          easier to navigate. Start with recent additions, browse popular songs, or visit an artist
          page to see the tracks associated with that performer. Artist pages provide a useful
          starting point for exploring a catalogue, while album pages gather recordings together so
          the sequence and context remain easy to follow.
        </p>
        <p>
          Search is another way to find a particular song or artist. Enter a title, performer, or
          phrase and move from the results to a dedicated song page. Those pages include
          server-rendered song and artist information, so shared links remain useful even before the
          interactive player has loaded. When a track is unavailable, ListenGeet can show that
          status clearly rather than presenting an empty page.
        </p>
        <h3>Listen together and make a collection</h3>
        <p>
          Music is often better when it becomes part of a shared moment. ListenGeet gives listeners
          ways to share music with friends and join listening sessions, while keeping the catalogue
          and public song pages accessible to visitors. Playlists bring songs together around an
          artist, a feeling, or an occasion. A public playlist page shows its name and track list,
          making it easy to understand what a link contains before choosing a song.
        </p>
        <p>
          ListenGeet is free to explore and does not put advertising between listeners and the
          music. The service is being built around clear song credits, thoughtful discovery, and a
          welcoming place for artists and listeners. Independent artists can contact the team about
          sharing their work. We want each release to be presented with its title and artist credit,
          and we review reports about music that may not have permission to appear.
        </p>
        <h3>A growing catalogue with people at its centre</h3>
        <p>
          Whether you arrive with a song in mind or want to hear something new, start with the
          latest additions, popular tracks, artists, or a playlist shared by someone you know.
          ListenGeet keeps the listening experience focused while offering practical details that
          help you decide what to play. Save a favourite, share a link, and let one song lead you to
          another. As the catalogue grows, the goal stays the same: make music easier to find and
          more enjoyable to share.
        </p>
      </details>
    </main>
  );
}
