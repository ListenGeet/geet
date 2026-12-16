import { useCallback, useEffect, useState } from 'react';
import { FlatList, Linking, RefreshControl, ScrollView, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { catalogueApi, type HomeData, type TopArtist } from '@/api';
import { useSession } from '@/auth';
import { ArtistCards } from '@/components/ArtistRow';
import { GuestStrip, OfflineBanner } from '@/components/Banners';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { CoverCard } from '@/components/CoverCard';
import { EmptyState } from '@/components/EmptyState';
import { MixCard } from '@/components/MixCard';
import { PromoBanner } from '@/components/PromoBanner';
import { Section } from '@/components/Section';
import { LoadingCards, LoadingRows } from '@/components/Skeleton';
import { T } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { TrackRows } from '@/components/TrackRows';
import { useLocale } from '@/i18n';
import { prefs } from '@/lib/prefs';
import { usePlayerActions } from '@/player/actions';
import { colors, layout } from '@/theme';

const FILTERS = [
  { value: '', label: null },
  { value: 'pa', label: 'ਪੰਜਾਬੀ' },
  { value: 'hi', label: 'हिन्दी' },
  { value: 'en', label: 'English' },
] as const;
const PREF_KEY = 'geet-home-language';

/** Home (doc 04), against GET /api/home. Sections follow the web HomeScreen. */
export default function Home() {
  const { api, status } = useSession();
  const { t } = useLocale();
  const { playTrack } = usePlayerActions();
  const [language, setLanguage] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void prefs.get(PREF_KEY).then((v) => {
      setLanguage(v ?? '');
      setReady(true);
    });
  }, []);
  const choose = (value: string) => {
    setLanguage(value);
    void prefs.set(PREF_KEY, value);
  };

  const query = useQuery<HomeData>({
    queryKey: ['home', language, status],
    queryFn: ({ signal }) => catalogueApi(api).home(language || undefined, signal),
    enabled: ready && status !== 'loading',
  });
  const refresh = useCallback(() => void query.refetch(), [query]);
  const data = query.data;
  const topArtists = useQuery<{ items: TopArtist[] }>({
    queryKey: ['top-artists', language],
    queryFn: () => catalogueApi(api).topArtists(language ? [language] : undefined, 24),
    enabled: ready && status !== 'loading',
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopBar home />
      <OfflineBanner />
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={refresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.surface}
          />
        }
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        {status === 'guest' ? <GuestStrip /> : null}
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={FILTERS}
          keyExtractor={(f) => f.value || 'all'}
          contentContainerStyle={{ paddingHorizontal: layout.gutter, paddingVertical: 12, gap: 8 }}
          renderItem={({ item }) => (
            <Chip
              label={item.label ?? t('home.all')}
              selected={language === item.value}
              onPress={() => choose(item.value)}
            />
          )}
        />
        {!ready || query.isLoading ? (
          <>
            <Section title={t('home.new')}>
              <LoadingCards />
            </Section>
            <Section title={t('home.popular')}>
              <LoadingRows />
            </Section>
          </>
        ) : query.isError ? (
          <EmptyState
            image="error"
            title={t('err.generic')}
            sentence={t('err.help')}
            action={<Button kind="secondary" label={t('action.retry')} onPress={refresh} />}
          />
        ) : !data || !data.newTracks.length ? (
          <EmptyState title={t('empty.nothing')} sentence={t('empty.songsSoon')} />
        ) : (
          <>
            {data.promos?.length ? (
              <View style={{ marginTop: 4 }}>
                <PromoBanner promos={data.promos} />
              </View>
            ) : null}
            {data.personalized && data.jumpBack?.length ? (
              <Section title={t('home.jumpBack')}>
                <TrackRows tracks={data.jumpBack} source="Jump back in" />
              </Section>
            ) : null}
            {data.personalized && data.dailyMixes?.length ? (
              <Section title={t('home.madeForYou')}>
                <FlatList
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  data={data.dailyMixes}
                  keyExtractor={(m) => m.id}
                  contentContainerStyle={{ paddingHorizontal: layout.gutter, gap: 12 }}
                  renderItem={({ item }) => (
                    <MixCard
                      name={item.name}
                      tracks={item.tracks}
                      onPress={() =>
                        item.tracks[0] && playTrack(item.tracks[0], item.tracks, item.name)
                      }
                    />
                  )}
                />
              </Section>
            ) : null}
            {data.personalized && data.artistsYouLike?.length ? (
              <Section title={t('home.artistsYouLike')}>
                <ArtistCards artists={data.artistsYouLike} />
              </Section>
            ) : null}
            <Section title={t('home.new')}>
              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={data.newTracks}
                keyExtractor={(x) => x.id}
                contentContainerStyle={{ paddingHorizontal: layout.gutter, gap: 12 }}
                renderItem={({ item }) => (
                  <CoverCard
                    title={item.title}
                    subtitle={item.artist}
                    coverUrl={item.coverUrl}
                    onPress={() => playTrack(item, data.newTracks, t('home.new'))}
                  />
                )}
              />
            </Section>
            {data.popular.length ? (
              <Section title={t('home.popular')}>
                <TrackRows tracks={data.popular} ranked source="Home" />
              </Section>
            ) : null}
            {data.artists.length ? (
              <Section title={t('home.artists')}>
                <ArtistCards artists={data.artists} />
              </Section>
            ) : null}
            {topArtists.data?.items.length ? (
              <Section title="Top artists">
                <ArtistCards
                  artists={topArtists.data.items.map((item) => ({
                    artist: item.artist,
                    artistKey: item.artistKey,
                    artistId: item.artistId,
                    coverUrl: item.coverUrl ?? item.imageUrl ?? undefined,
                    imageUrl: item.imageUrl,
                    plays: item.plays,
                  }))}
                />
              </Section>
            ) : null}
            <View style={{ marginTop: 32, marginHorizontal: layout.gutter, gap: 8 }}>
              <T variant="h2">Make music? Be one of our first artists.</T>
              <T variant="body" color={colors.text2}>
                Free. No ads. You keep your rights. Credit on every song. Uploads are opening soon.
              </T>
              <View style={{ alignSelf: 'flex-start', marginTop: 4 }}>
                <Button
                  label="Get in touch"
                  onPress={() =>
                    void Linking.openURL(
                      'mailto:hello@listengeet.com?subject=Artist%20on%20ListenGeet',
                    )
                  }
                />
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}
