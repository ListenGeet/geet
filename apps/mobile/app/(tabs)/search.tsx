import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { ClockCounterClockwise, MagnifyingGlass, X } from 'phosphor-react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { catalogueApi, type SearchData, type Track } from '@/api';
import { useSession } from '@/auth';
import { ArtistCards } from '@/components/ArtistRow';
import { OfflineBanner } from '@/components/Banners';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { Section } from '@/components/Section';
import { LoadingRows } from '@/components/Skeleton';
import { T } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { TrackRows } from '@/components/TrackRows';
import { useLocale } from '@/i18n';
import { SEARCH_DEBOUNCE_MS, useDebounced } from '@/lib/debounce';
import { languageLabel } from '@/lib/format';
import { guestRecents, pushRecent } from '@/lib/recentSearches';
import { colors, layout, radii } from '@/theme';

type Type = 'all' | 'songs' | 'artists';
interface Browse {
  language?: string;
  genre?: string;
}
const TILE_FILLS = [colors.surface, colors.midnight, colors.plum] as const;

/**
 * Search (doc 04): recent searches, 250 ms debounce, songs/artists, language and genre browse.
 * Transliteration is handled by the API's search (see gap list), so the query is sent as typed.
 */
export default function Search() {
  const { api, status } = useSession();
  const { t } = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const catalogue = catalogueApi(api);
  const [text, setText] = useState('');
  const [type, setType] = useState<Type>('all');
  const [browse, setBrowse] = useState<Browse>({});
  const [recent, setRecent] = useState<string[]>([]);
  const q = useDebounced(text.trim(), SEARCH_DEBOUNCE_MS);
  const browsing = !q && (!!browse.language || !!browse.genre);

  const loadRecents = useCallback(async () => {
    if (status === 'ready') {
      try {
        setRecent((await catalogue.searchHistory()).items.map((i) => i.query));
      } catch {
        setRecent([]);
      }
    } else if (status === 'guest') setRecent(await guestRecents.load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);
  useEffect(() => void loadRecents(), [loadRecents]);

  const languages = useQuery({
    queryKey: ['browse', 'languages'],
    queryFn: () => catalogue.browseLanguages(),
    staleTime: 300_000,
  });
  const genres = useQuery({
    queryKey: ['browse', 'genres'],
    queryFn: () => catalogue.browseGenres(),
    staleTime: 300_000,
  });

  const results = useQuery<SearchData>({
    queryKey: ['search', q, type, browse.language ?? ''],
    queryFn: ({ signal }) => catalogue.search(q, { type, language: browse.language, signal }),
    enabled: !!q,
  });
  const browseTracks = useQuery<{ items: Track[] }>({
    queryKey: ['browse-tracks', browse],
    queryFn: () => catalogue.tracks({ language: browse.language, genre: browse.genre, limit: 50 }),
    enabled: browsing,
  });

  const remember = (query: string) => {
    const next = pushRecent(recent, query);
    setRecent(next);
    if (status === 'ready') void catalogue.saveSearch(query).catch(() => undefined);
    else void guestRecents.save(next);
  };
  const forget = (query: string) => {
    setRecent((r) => r.filter((x) => x !== query));
    if (status === 'ready') void catalogue.removeSearch(query).catch(() => undefined);
    else void guestRecents.save(recent.filter((x) => x !== query));
  };
  const clearAll = () => {
    setRecent([]);
    void catalogue.clearSearchHistory().catch(() => undefined);
    void queryClient.invalidateQueries({ queryKey: ['search'] });
  };

  const tiles = (items: string[], kind: 'language' | 'genre') => (
    <View
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: layout.gutter }}
    >
      {items.map((item, i) => (
        <Pressable
          key={item}
          accessibilityRole="button"
          accessibilityLabel={kind === 'language' ? languageLabel(item) : item}
          onPress={() => setBrowse(kind === 'language' ? { language: item } : { genre: item })}
          style={({ pressed }) => ({
            width: '47.8%',
            height: 120,
            borderRadius: radii.cover,
            padding: 12,
            justifyContent: 'flex-end',
            backgroundColor: TILE_FILLS[i % TILE_FILLS.length],
            transform: [{ scale: pressed ? 0.98 : 1 }],
          })}
        >
          <T
            variant="h1"
            style={{ fontFamily: 'Outfit-800', fontSize: 28, lineHeight: 34 }}
            numberOfLines={2}
          >
            {kind === 'language' ? languageLabel(item) : item}
          </T>
        </Pressable>
      ))}
    </View>
  );

  const data = results.data;
  const hasResults = !!data && (data.songs.length > 0 || data.artists.length > 0);
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopBar
        title={browsing ? languageLabel(browse.language ?? browse.genre ?? '') : t('nav.search')}
      />
      <OfflineBanner />
      <View style={{ paddingHorizontal: layout.gutter, paddingBottom: 8 }}>
        <View
          style={{
            height: 44,
            borderRadius: radii.pill,
            backgroundColor: colors.surface,
            flexDirection: 'row',
            alignItems: 'center',
            paddingLeft: 14,
          }}
        >
          <Icon as={MagnifyingGlass} size={20} color={colors.text2} />
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={t('search.placeholder')}
            placeholderTextColor={colors.text3}
            accessibilityLabel={t('search.placeholder')}
            returnKeyType="search"
            autoCorrect={false}
            onSubmitEditing={() => text.trim() && remember(text.trim())}
            style={{
              flex: 1,
              color: colors.text,
              fontFamily: 'Inter-400',
              fontSize: 15,
              paddingHorizontal: 10,
              height: 44,
            }}
            selectionColor={colors.accent}
          />
          {text ? (
            <IconButton
              icon={X}
              size={20}
              label={t('a11y.clearSearch')}
              onPress={() => setText('')}
            />
          ) : null}
        </View>
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        {browsing ? (
          <View style={{ gap: 8 }}>
            <View style={{ alignItems: 'flex-start', paddingHorizontal: layout.gutter }}>
              <Button kind="text" small label={t('action.cancel')} onPress={() => setBrowse({})} />
            </View>
            {browseTracks.isLoading ? (
              <LoadingRows />
            ) : browseTracks.isError ? (
              <EmptyState
                image="offline"
                title={t('err.generic')}
                sentence={t('err.help')}
                action={
                  <Button
                    kind="secondary"
                    label={t('action.retry')}
                    onPress={() => void browseTracks.refetch()}
                  />
                }
              />
            ) : browseTracks.data?.items.length ? (
              <TrackRows tracks={browseTracks.data.items} source="Search" />
            ) : (
              <EmptyState title={t('empty.nothing')} sentence={t('empty.songsSoon')} />
            )}
          </View>
        ) : !text.trim() ? (
          <>
            {recent.length ? (
              <Section title={t('search.recent')}>
                {recent.map((item) => (
                  <View
                    key={item}
                    style={{ height: 48, flexDirection: 'row', alignItems: 'center' }}
                  >
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setText(item)}
                      style={{
                        flex: 1,
                        height: 48,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                        paddingLeft: layout.gutter,
                      }}
                    >
                      <Icon as={ClockCounterClockwise} size={20} color={colors.text2} />
                      <T variant="body" numberOfLines={1} style={{ flex: 1 }}>
                        {item}
                      </T>
                    </Pressable>
                    <IconButton
                      icon={X}
                      size={18}
                      label={`Remove ${item}`}
                      onPress={() => forget(item)}
                    />
                  </View>
                ))}
                {status === 'ready' ? (
                  <View style={{ alignItems: 'flex-start', paddingHorizontal: layout.gutter }}>
                    <Button kind="text" small label={t('search.clear')} onPress={clearAll} />
                  </View>
                ) : null}
              </Section>
            ) : null}
            {languages.data?.items.length ? (
              <Section title={t('search.browseLanguage')}>
                {tiles(languages.data.items, 'language')}
              </Section>
            ) : null}
            {genres.data?.items.length ? (
              <Section title={t('search.browseGenre')}>{tiles(genres.data.items, 'genre')}</Section>
            ) : null}
          </>
        ) : (
          <>
            <View
              style={{
                flexDirection: 'row',
                paddingHorizontal: layout.gutter,
                gap: 20,
                borderBottomWidth: 1,
                borderBottomColor: colors.line,
              }}
              accessibilityRole="tablist"
            >
              {(['all', 'songs', 'artists'] as const).map((value) => (
                <Pressable
                  key={value}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: type === value }}
                  onPress={() => setType(value)}
                  style={{ minHeight: layout.minTouch, justifyContent: 'center' }}
                >
                  <T variant="rowTitle" color={type === value ? colors.text : colors.text2}>
                    {value === 'all'
                      ? t('home.all')
                      : value === 'songs'
                        ? t('search.songs')
                        : t('search.artists')}
                  </T>
                  {type === value ? (
                    <View
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        bottom: -1,
                        height: 3,
                        borderRadius: 2,
                        backgroundColor: colors.accent,
                      }}
                    />
                  ) : null}
                </Pressable>
              ))}
            </View>
            {q !== text.trim() || results.isLoading ? (
              <LoadingRows />
            ) : results.isError ? (
              <EmptyState
                image="offline"
                title={t('err.generic')}
                sentence={t('err.help')}
                action={
                  <Button
                    kind="secondary"
                    label={t('action.retry')}
                    onPress={() => void results.refetch()}
                  />
                }
              />
            ) : !hasResults ? (
              <EmptyState
                image="no-results"
                title={t('search.noResults', { query: q })}
                sentence={t('search.noResultsHelp')}
                action={
                  <Button
                    kind="secondary"
                    label={t('search.askGeet')}
                    onPress={() => router.push('/assistant')}
                  />
                }
              />
            ) : (
              <>
                {data && data.songs.length && type !== 'artists' ? (
                  <Section title={t('search.songs')}>
                    <TrackRows tracks={data.songs} source="Search" />
                  </Section>
                ) : null}
                {data && data.artists.length && type !== 'songs' ? (
                  <Section title={t('search.artists')}>
                    <ArtistCards
                      artists={data.artists.map((a) => ({
                        artist: a.name,
                        artistKey: a.id,
                        artistId: a.id,
                        coverUrl: a.coverUrl,
                        plays: a.plays,
                      }))}
                    />
                  </Section>
                ) : null}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}
