import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, View } from 'react-native';
import { DotsThree, PencilSimple, ShareNetwork, Trash, ArrowsDownUp } from 'phosphor-react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { errorMessage, libraryApi, type Track } from '@/api';
import { useSession } from '@/auth';
import { OfflineBanner } from '@/components/Banners';
import { Button } from '@/components/Button';
import { Cover } from '@/components/Cover';
import { useConfirm, useNamePrompt } from '@/components/Dialogs';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { MiniPlayer } from '@/components/MiniPlayer';
import { PlaylistCover } from '@/components/PlaylistCover';
import { ReorderRow } from '@/components/ReorderRow';
import { Sheet } from '@/components/Sheet';
import { LoadingRows } from '@/components/Skeleton';
import { T } from '@/components/Text';
import { toast } from '@/components/Toast';
import { TopBar } from '@/components/TopBar';
import { TrackRows } from '@/components/TrackRows';
import { useLocale } from '@/i18n';
import { shareUrl } from '@/lib/links';
import { moveItem, playlistTracks } from '@/lib/playlist';
import * as engine from '@/player/engine';
import { colors, layout } from '@/theme';

/**
 * Playlist page. The API has no single-playlist GET, so the page reads `GET /api/playlists` (same
 * as the web page) and finds the playlist by id. User playlists can be renamed, reordered
 * (PATCH with the ordered trackIds) and deleted; Daily Mixes are read-only.
 */
export default function PlaylistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { api } = useSession();
  const { t } = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const lib = libraryApi(api);
  const askName = useNamePrompt((s) => s.ask);
  const askConfirm = useConfirm((s) => s.ask);
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [order, setOrder] = useState<Track[]>([]);
  const query = useQuery({ queryKey: ['playlists'], queryFn: () => lib.playlists() });
  const playlist = query.data?.items.find((p) => p.id === id);
  const tracks = useMemo(() => (playlist ? playlistTracks(playlist) : []), [playlist]);
  const editable = playlist?.kind === 'user';
  const title =
    playlist?.kind === 'mix'
      ? t('lib.dailyMix', { n: playlist.mix_index ?? 1 })
      : (playlist?.name ?? '');

  useEffect(() => {
    if (!editing) setOrder(tracks);
  }, [tracks, editing]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['playlists'] });
  const saveOrder = async () => {
    setEditing(false);
    if (!playlist || order.every((x, i) => x.id === tracks[i]?.id)) return;
    try {
      await lib.reorderPlaylist(
        playlist.id,
        order.map((x) => x.id),
      );
      void invalidate();
    } catch (err) {
      toast(errorMessage(err));
      setOrder(tracks);
    }
  };
  const rename = () =>
    playlist &&
    askName({
      title: t('lib.rename'),
      initial: playlist.name,
      submitLabel: t('lib.save'),
      run: async (name) => {
        try {
          await lib.renamePlaylist(playlist.id, name);
          void invalidate();
        } catch (err) {
          toast(errorMessage(err));
        }
      },
    });
  const remove = () =>
    playlist &&
    askConfirm({
      title: t('lib.deleteConfirm', { name: playlist.name }),
      confirmLabel: t('lib.delete'),
      run: async () => {
        try {
          await lib.deletePlaylist(playlist.id);
          toast(t('lib.deleted'));
          void invalidate();
          router.back();
        } catch (err) {
          toast(errorMessage(err));
        }
      },
    });

  const row = (icon: typeof Trash, label: string, onPress: () => void, color?: string) => (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        setMenu(false);
        onPress();
      }}
      style={({ pressed }) => ({
        height: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        paddingHorizontal: 24,
        backgroundColor: pressed ? colors.raised : 'transparent',
      })}
    >
      <Icon as={icon} color={color} />
      <T variant="rowTitle" color={color}>
        {label}
      </T>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopBar
        back
        title={title}
        right={
          playlist ? (
            <IconButton icon={DotsThree} label={t('player.menu')} onPress={() => setMenu(true)} />
          ) : null
        }
      />
      <OfflineBanner />
      {query.isLoading ? (
        <LoadingRows />
      ) : !playlist ? (
        <EmptyState
          title={t('lib.notFound')}
          action={<Button label={t('lib.title')} onPress={() => router.replace('/library')} />}
        />
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
          <View style={{ alignItems: 'center', gap: 8, paddingVertical: 16 }}>
            <PlaylistCover tracks={tracks} size={160} title={title} />
            <T variant="h1" style={{ textAlign: 'center', paddingHorizontal: layout.gutter }}>
              {title}
            </T>
            <T variant="meta" color={colors.text2}>
              {playlist.kind === 'mix'
                ? t('lib.mixReadOnly')
                : t('lib.songsCount', { n: tracks.length })}
            </T>
          </View>
          {tracks.length ? (
            <View
              style={{
                flexDirection: 'row',
                gap: 8,
                paddingHorizontal: layout.gutter,
                paddingBottom: 8,
              }}
            >
              <Button
                label={t('lib.playAll')}
                style={{ flex: 1 }}
                onPress={() => void engine.playTrack(tracks[0]!, tracks, title)}
              />
              <Button
                label={t('lib.shuffleAll')}
                kind="secondary"
                style={{ flex: 1 }}
                onPress={() => {
                  engine.setShuffle(true);
                  void engine.playTrack(
                    tracks[Math.floor(Math.random() * tracks.length)]!,
                    tracks,
                    title,
                  );
                }}
              />
            </View>
          ) : (
            <EmptyState title={t('empty.nothing')} sentence={t('lib.playlistEmpty')} />
          )}
          {editing ? (
            <View>
              <View style={{ alignItems: 'flex-end', paddingHorizontal: layout.gutter }}>
                <Button small label={t('lib.done')} onPress={() => void saveOrder()} />
              </View>
              {order.map((track, i) => (
                <ReorderRow
                  key={track.id}
                  index={i}
                  count={order.length}
                  label={t('player.reorder', { title: track.title })}
                  onMove={(to) => setOrder((o) => moveItem(o, i, to))}
                >
                  <Cover uri={track.coverUrl} title={track.title} size={44} />
                  <View style={{ flex: 1 }}>
                    <T variant="rowTitle" numberOfLines={1}>
                      {track.title}
                    </T>
                    <T variant="meta" color={colors.text2} numberOfLines={1}>
                      {track.artist}
                    </T>
                  </View>
                </ReorderRow>
              ))}
            </View>
          ) : (
            <TrackRows
              tracks={tracks}
              source={title}
              playlistId={editable ? playlist.id : undefined}
            />
          )}
        </ScrollView>
      )}
      <MiniPlayer />
      <Sheet open={menu} onClose={() => setMenu(false)} label={t('player.menu')}>
        {editable ? row(PencilSimple, t('lib.rename'), rename) : null}
        {editable && tracks.length > 1
          ? row(ArrowsDownUp, t('lib.reorder'), () => {
              setOrder(tracks);
              setEditing(true);
            })
          : null}
        {editable
          ? row(
              ShareNetwork,
              t('menu.share'),
              () => void Share.share({ message: `${title}\n${shareUrl.playlist(playlist!.id)}` }),
            )
          : null}
        {editable ? row(Trash, t('lib.delete'), remove, colors.danger) : null}
      </Sheet>
    </View>
  );
}
