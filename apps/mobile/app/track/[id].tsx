import { View } from 'react-native';
import { DotsThree } from 'phosphor-react-native';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ApiError, type Track } from '@/api';
import { useSession } from '@/auth';
import { OfflineBanner } from '@/components/Banners';
import { Button } from '@/components/Button';
import { Cover } from '@/components/Cover';
import { EmptyState } from '@/components/EmptyState';
import { Equalizer } from '@/components/Equalizer';
import { IconButton } from '@/components/IconButton';
import { T } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { useTrackMenu } from '@/components/TrackMenu';
import { useLocale } from '@/i18n';
import { usePlayerActions } from '@/player/actions';
import { colors, layout } from '@/theme';

/**
 * Legacy /t/{id} and canonical /song/{slug-id} links land here. Guests can open it and play the
 * 40 second preview; the player applies the preview rules, not this screen.
 */
export default function TrackScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { api } = useSession();
  const { t } = useLocale();
  const router = useRouter();
  const { playTrack } = usePlayerActions();
  const openMenu = useTrackMenu((s) => s.open);
  const query = useQuery({
    queryKey: ['track', id],
    queryFn: async () =>
      (await api<{ track: Track }>(`/api/tracks/${encodeURIComponent(String(id))}`)).track,
    enabled: !!id,
    retry: (count, err) => !(err instanceof ApiError && err.status === 404) && count < 1,
  });
  const track = query.data;
  const missing = query.error instanceof ApiError && query.error.status === 404;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopBar back />
      <OfflineBanner />
      {query.isLoading ? (
        <View style={{ alignItems: 'center', paddingTop: 96 }}>
          <Equalizer size={48} />
        </View>
      ) : missing ? (
        <EmptyState
          image="no-results"
          title={t('track.missing')}
          action={<Button label={t('nav.search')} onPress={() => router.replace('/search')} />}
        />
      ) : query.isError || !track ? (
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
        <View
          style={{
            alignItems: 'center',
            gap: 12,
            paddingHorizontal: layout.gutter,
            paddingTop: 16,
          }}
        >
          <Cover uri={track.coverUrl} title={track.title} size={256} />
          <T variant="display" accessibilityRole="header" style={{ textAlign: 'center' }}>
            {track.title}
          </T>
          <T variant="body" color={colors.text2} style={{ textAlign: 'center' }}>
            {track.artist}
          </T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 8 }}>
            <Button
              label={t('action.play')}
              onPress={() => void playTrack(track, [track], 'Share')}
            />
            <IconButton
              icon={DotsThree}
              label={t('a11y.openMenu', { title: track.title })}
              onPress={() => openMenu(track)}
            />
          </View>
        </View>
      )}
    </View>
  );
}
