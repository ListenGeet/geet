import { FlatList, Pressable, View } from 'react-native';
import { Play } from 'phosphor-react-native';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { catalogueApi, ApiError } from '@/api';
import { useSession } from '@/auth';
import { OfflineBanner } from '@/components/Banners';
import { MiniPlayer } from '@/components/MiniPlayer';
import { Button } from '@/components/Button';
import { Cover } from '@/components/Cover';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { LoadingRows } from '@/components/Skeleton';
import { T } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { TrackRows } from '@/components/TrackRows';
import { useLocale } from '@/i18n';
import { usePlayerActions } from '@/player/actions';
import { colors, layout } from '@/theme';

/** Artist page (doc 04): header, play button, songs by popularity. */
export default function ArtistScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const { api } = useSession();
  const { t } = useLocale();
  const router = useRouter();
  const { playTrack } = usePlayerActions();
  const query = useQuery({
    queryKey: ['artist', key],
    queryFn: () => catalogueApi(api).artist(String(key)),
    enabled: !!key,
    retry: (count, err) => !(err instanceof ApiError && err.status === 404) && count < 1,
  });
  const data = query.data;
  const missing = query.error instanceof ApiError && query.error.status === 404;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopBar back title={data?.name ?? ''} />
      <OfflineBanner />
      {query.isLoading ? (
        <LoadingRows />
      ) : missing ? (
        <EmptyState
          title={t('artist.missing')}
          action={<Button label={t('nav.search')} onPress={() => router.replace('/search')} />}
        />
      ) : query.isError || !data ? (
        <EmptyState
          image="error"
          title={t('err.generic')}
          sentence={t('err.help')}
          action={
            <Button
              kind="secondary"
              label={t('action.retry')}
              onPress={() => void query.refetch()}
            />
          }
        />
      ) : (
        <FlatList
          data={[0]}
          keyExtractor={() => 'body'}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={() => (
            <View>
              <View style={{ alignItems: 'center', gap: 8, paddingVertical: 16 }}>
                <Cover
                  uri={data.imageUrl ?? data.tracks[0]?.coverUrl}
                  title={data.name}
                  size={160}
                  circle
                />
                <T
                  variant="display"
                  style={{ textAlign: 'center', paddingHorizontal: layout.gutter }}
                >
                  {data.name}
                </T>
                <T variant="meta" color={colors.text2}>
                  {t('home.songs', { n: data.tracks.length })}
                </T>
              </View>
              <View
                style={{
                  paddingHorizontal: layout.gutter,
                  paddingBottom: 8,
                  alignItems: 'flex-start',
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('action.play')}
                  onPress={() =>
                    data.tracks[0] && playTrack(data.tracks[0], data.tracks, data.name)
                  }
                  style={({ pressed }) => ({
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    backgroundColor: pressed ? colors.accentPress : colors.accent,
                    alignItems: 'center',
                    justifyContent: 'center',
                  })}
                >
                  <Icon as={Play} color={colors.onAccent} active size={26} />
                </Pressable>
              </View>
              <T
                variant="h2"
                style={{ paddingHorizontal: layout.gutter, marginTop: 16, marginBottom: 8 }}
              >
                {t('artist.songs')}
              </T>
              <TrackRows tracks={data.tracks} source={data.name} />
            </View>
          )}
        />
      )}
      <MiniPlayer />
    </View>
  );
}
