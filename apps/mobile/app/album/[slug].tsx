import { FlatList, Pressable, View } from 'react-native';
import { Play } from 'phosphor-react-native';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ApiError, catalogueApi } from '@/api';
import { useSession } from '@/auth';
import { OfflineBanner } from '@/components/Banners';
import { Button } from '@/components/Button';
import { Cover } from '@/components/Cover';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { MiniPlayer } from '@/components/MiniPlayer';
import { LoadingRows } from '@/components/Skeleton';
import { T } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { TrackRows } from '@/components/TrackRows';
import { useLocale } from '@/i18n';
import { usePlayerActions } from '@/player/actions';
import { colors, layout } from '@/theme';

/** Album page (`GET /api/albums/{slug}`, slug = `album--artist`): cover, play, track list. */
export default function AlbumScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { api } = useSession();
  const { t } = useLocale();
  const router = useRouter();
  const { playTrack } = usePlayerActions();
  const query = useQuery({
    queryKey: ['album', slug],
    queryFn: () => catalogueApi(api).album(String(slug)),
    enabled: !!slug,
    retry: (count, err) => !(err instanceof ApiError && err.status === 404) && count < 1,
  });
  const data = query.data;
  const missing = query.error instanceof ApiError && query.error.status === 404;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopBar back title={data?.title ?? ''} />
      <OfflineBanner />
      {query.isLoading ? (
        <LoadingRows />
      ) : missing ? (
        <EmptyState
          title={t('album.missing')}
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
                <Cover uri={data.tracks[0]?.coverUrl} title={data.title} size={160} />
                <T variant="h1" style={{ textAlign: 'center', paddingHorizontal: layout.gutter }}>
                  {data.title}
                </T>
                <Pressable
                  accessibilityRole="link"
                  onPress={() =>
                    router.push({
                      pathname: '/artist/[key]',
                      params: { key: data.artist.normalize('NFKC').toLocaleLowerCase('en') },
                    })
                  }
                >
                  <T variant="body" color={colors.text2}>
                    {t('album.label')} · {data.artist}
                  </T>
                </Pressable>
                <T variant="meta" color={colors.text2}>
                  {t('lib.songsCount', { n: data.tracks.length })}
                </T>
              </View>
              <View style={{ paddingHorizontal: layout.gutter, alignItems: 'flex-start' }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('action.play')}
                  onPress={() =>
                    data.tracks[0] && playTrack(data.tracks[0], data.tracks, data.title)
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
              <TrackRows tracks={data.tracks} source={data.title} />
            </View>
          )}
        />
      )}
      <MiniPlayer />
    </View>
  );
}
