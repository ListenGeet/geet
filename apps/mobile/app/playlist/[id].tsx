import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import {
  ArrowsDownUp,
  Check,
  LinkSimple,
  PencilSimple,
  ShareNetwork,
  Trash,
  UsersThree,
  DotsThree,
} from 'phosphor-react-native';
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
import {
  isShareable,
  moveItem,
  playlistTracks,
  VISIBILITIES,
  type Visibility,
} from '@/lib/playlist';
import * as engine from '@/player/engine';
import { colors, layout } from '@/theme';

/**
 * Playlist page. Owners read `GET /api/playlists` (no single-playlist GET exists) and can rename,
 * reorder (PATCH with ordered trackIds), set sharing (PATCH visibility) and delete. Daily Mixes are
 * read-only. Anyone else (guests included) reads `GET /api/public/playlists/{id}`, which only
 * returns unlisted or public playlists.
 */
export default function PlaylistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { api, status } = useSession();
  const { t } = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const lib = libraryApi(api);
  const askName = useNamePrompt((s) => s.ask);
  const askConfirm = useConfirm((s) => s.ask);
  const [menu, setMenu] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [order, setOrder] = useState<Track[]>([]);

  const own = useQuery({
    queryKey: ['playlists'],
    queryFn: () => lib.playlists(),
    enabled: status === 'ready',
  });
  const owned = own.data?.items.find((p) => p.id === id);
  const needPublic = !owned && (status === 'guest' || own.isFetched);
  const shared = useQuery({
    queryKey: ['public-playlist', id],
    queryFn: () => lib.publicPlaylist(String(id)),
    enabled: !!id && needPublic,
    retry: false,
  });

  const tracks = useMemo(
    () => (owned ? playlistTracks(owned) : (shared.data?.tracks ?? [])),
    [owned, shared.data],
  );
  const editable = owned?.kind === 'user';
  const visibility: Visibility = owned?.visibility ?? 'private';
  const name = owned?.name ?? shared.data?.name ?? '';
  const title = owned?.kind === 'mix' ? t('lib.dailyMix', { n: owned.mix_index ?? 1 }) : name;
  const loading =
    status === 'loading' ||
    (status === 'ready' && own.isLoading) ||
    (!owned && needPublic && shared.isLoading);
  const found = !!owned || !!shared.data;

  useEffect(() => {
    if (!editing) setOrder(tracks);
  }, [tracks, editing]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['playlists'] });
  const saveOrder = async () => {
    setEditing(false);
    if (!owned || order.every((x, i) => x.id === tracks[i]?.id)) return;
    try {
      await lib.reorderPlaylist(
        owned.id,
        order.map((x) => x.id),
      );
      void invalidate();
    } catch (err) {
      toast(errorMessage(err));
      setOrder(tracks);
    }
  };
  const rename = () =>
    owned &&
    askName({
      title: t('lib.rename'),
      initial: owned.name,
      submitLabel: t('lib.save'),
      run: async (next) => {
        try {
          await lib.renamePlaylist(owned.id, next);
          void invalidate();
        } catch (err) {
          toast(errorMessage(err));
        }
      },
    });
  const remove = () =>
    owned &&
    askConfirm({
      title: t('lib.deleteConfirm', { name: owned.name }),
      confirmLabel: t('lib.delete'),
      run: async () => {
        try {
          await lib.deletePlaylist(owned.id);
          toast(t('lib.deleted'));
          void invalidate();
          router.back();
        } catch (err) {
          toast(errorMessage(err));
        }
      },
    });
  const setVisibility = async (next: Visibility) => {
    if (!owned) return;
    setSharing(false);
    try {
      await lib.setVisibility(owned.id, next);
      void invalidate();
    } catch {
      toast(t('lib.shareFailed'));
    }
  };
  const link = owned ? shareUrl.playlist(owned.id) : shareUrl.playlist(String(id));
  const shareLink = () => {
    if (owned && !isShareable(visibility)) return toast(t('lib.shareFirst'));
    void Share.share({ message: `${title}\n${link}` });
  };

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
          found ? (
            <IconButton icon={DotsThree} label={t('player.menu')} onPress={() => setMenu(true)} />
          ) : null
        }
      />
      <OfflineBanner />
      {loading ? (
        <LoadingRows />
      ) : !found ? (
        <EmptyState
          title={t('lib.notFound')}
          action={<Button label={t('nav.home')} onPress={() => router.replace('/')} />}
        />
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
          <View style={{ alignItems: 'center', gap: 8, paddingVertical: 16 }}>
            <PlaylistCover tracks={tracks} size={160} title={title} />
            <T variant="h1" style={{ textAlign: 'center', paddingHorizontal: layout.gutter }}>
              {title}
            </T>
            <T variant="meta" color={colors.text2}>
              {owned?.kind === 'mix'
                ? t('lib.mixReadOnly')
                : `${t('lib.songsCount', { n: tracks.length })}${editable ? ` · ${t(`lib.vis.${visibility}`)}` : ''}`}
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
              playlistId={editable ? owned!.id : undefined}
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
        {editable ? row(UsersThree, t('lib.sharing'), () => setSharing(true)) : null}
        {editable && isShareable(visibility)
          ? row(LinkSimple, t('lib.copyLink'), () => {
              void Clipboard.setStringAsync(link).then(() => toast(t('lib.linkCopied')));
            })
          : null}
        {!owned || editable ? row(ShareNetwork, t('menu.share'), shareLink) : null}
        {editable ? row(Trash, t('lib.delete'), remove, colors.danger) : null}
      </Sheet>
      <Sheet open={sharing} onClose={() => setSharing(false)} label={t('lib.sharing')}>
        <T variant="h2" style={{ paddingHorizontal: 24, paddingBottom: 8 }}>
          {t('lib.sharing')}
        </T>
        {VISIBILITIES.map((v) => (
          <Pressable
            key={v}
            accessibilityRole="radio"
            accessibilityState={{ selected: visibility === v }}
            onPress={() => void setVisibility(v)}
            style={({ pressed }) => ({
              minHeight: 56,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 24,
              backgroundColor: pressed ? colors.raised : 'transparent',
            })}
          >
            <View style={{ flex: 1 }}>
              <T variant="rowTitle" color={visibility === v ? colors.accent : colors.text}>
                {t(`lib.vis.${v}`)}
              </T>
              <T variant="meta" color={colors.text2}>
                {t(`lib.visHelp.${v}`)}
              </T>
            </View>
            {visibility === v ? <Icon as={Check} color={colors.accent} /> : null}
          </Pressable>
        ))}
      </Sheet>
    </View>
  );
}
