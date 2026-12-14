import type { ComponentType } from 'react';
import { Pressable, ScrollView, Share, View } from 'react-native';
import {
  ArrowCircleDown,
  CheckCircle,
  Heart,
  VinylRecord,
  Flag,
  ListPlus,
  MinusCircle,
  PaperPlaneTilt,
  PlaylistIcon,
  ShareNetwork,
  SkipForward,
  User,
  Waveform,
} from 'phosphor-react-native';
import { create } from 'zustand';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { errorMessage, libraryApi, type Track } from '@/api';
import { useSession } from '@/auth';
import { useRequireAuth } from '@/auth/gate';
import { useLocale } from '@/i18n';
import { albumSlug } from '@/lib/album';
import { shareUrl } from '@/lib/links';
import { useJamActions } from '@/jam/actions';
import { selectInJam, useJamStore } from '@/jam/store';
import { useDownload } from '@/offline/useDownload';
import * as engine from '@/player/engine';
import { useFavourite } from '@/player/useFavourite';
import { colors } from '@/theme';
import { Icon } from './Icon';
import { usePlaylistPicker } from './PlaylistPicker';
import { useReportSheet } from './ReportSheet';
import { Sheet } from './Sheet';
import { useSuggestSheet } from './SuggestSheet';
import { T } from './Text';
import { toast } from './Toast';

interface MenuState {
  track: Track | null;
  /** Set when the menu was opened from inside one of the user's playlists. */
  playlistId: string | null;
  open: (t: Track, playlistId?: string) => void;
  close: () => void;
}

export const useTrackMenu = create<MenuState>((set) => ({
  track: null,
  playlistId: null,
  open: (track, playlistId) => set({ track, playlistId: playlistId ?? null }),
  close: () => set({ track: null }),
}));

type Glyph = ComponentType<{ size?: number; color?: string; weight?: 'regular' | 'fill' | 'bold' }>;

function Row({
  icon,
  label,
  onPress,
  active,
  color,
}: {
  icon: Glyph;
  label: string;
  onPress: () => void;
  active?: boolean;
  color?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        height: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        paddingHorizontal: 24,
        backgroundColor: pressed ? colors.raised : 'transparent',
      })}
    >
      <Icon as={icon} active={active} color={color} />
      <T variant="rowTitle" color={color}>
        {label}
      </T>
    </Pressable>
  );
}

/**
 * Track menu (doc 03). Items: Add to queue, Play next, Add to playlist, Favourite, Download,
 * Go to artist, Share, and Remove from this playlist when opened inside a playlist.
 * Suggest, Add to jam (only while in a jam) and Report. Account-only items open the sign-in gate for guests.
 */
export function TrackMenuHost() {
  const { track, playlistId, close } = useTrackMenu();
  const { t } = useLocale();
  const router = useRouter();
  const { api } = useSession();
  const queryClient = useQueryClient();
  const inJam = useJamStore(selectInJam);
  const jams = useJamActions();
  const suggest = useSuggestSheet((s) => s.show);
  const report = useReportSheet((s) => s.show);
  const requireAuth = useRequireAuth();
  const openPicker = usePlaylistPicker((s) => s.open);
  const fav = useFavourite(track);
  const dl = useDownload(track);
  return (
    <Sheet open={track !== null} onClose={close} label={track?.title ?? ''}>
      {track ? (
        <View>
          <View style={{ paddingHorizontal: 24, paddingBottom: 8 }}>
            <T variant="rowTitle" numberOfLines={1}>
              {track.title}
            </T>
            <T variant="meta" color={colors.text2} numberOfLines={1}>
              {track.artist}
            </T>
          </View>
          <ScrollView style={{ maxHeight: 440 }}>
            <Row
              icon={ListPlus}
              label={t('menu.addToQueue')}
              onPress={() => {
                close();
                engine.addToQueue(track);
                toast(t('player.addedToQueue'));
              }}
            />
            <Row
              icon={SkipForward}
              label={t('menu.playNext')}
              onPress={() => {
                close();
                engine.playNextInQueue(track);
                toast(t('player.playingNext'));
              }}
            />
            <Row
              icon={PlaylistIcon}
              label={t('lib.addToPlaylist')}
              onPress={() => {
                close();
                if (requireAuth('playlist')) openPicker(track);
              }}
            />
            <Row
              icon={Heart}
              active={fav.on}
              color={fav.on ? colors.accent : undefined}
              label={fav.on ? t('player.unfavourite') : t('player.favourite')}
              onPress={() => {
                close();
                void fav.toggle();
              }}
            />
            <Row
              icon={dl.state === 'saved' ? CheckCircle : ArrowCircleDown}
              active={dl.state === 'saved'}
              color={dl.state === 'saved' ? colors.accent : undefined}
              label={dl.state === 'saved' ? t('dl.removeDownload') : t('dl.download')}
              onPress={() => {
                close();
                void dl.toggle();
              }}
            />
            {track.album ? (
              <Row
                icon={VinylRecord}
                label={t('menu.goToAlbum')}
                onPress={() => {
                  close();
                  router.push({
                    pathname: '/album/[slug]',
                    params: { slug: albumSlug(track.album!, track.artist) },
                  });
                }}
              />
            ) : null}
            <Row
              icon={User}
              label={t('menu.goToArtist')}
              onPress={() => {
                const first = track.artist.split(',')[0]?.trim() ?? track.artist;
                close();
                router.push({
                  pathname: '/artist/[key]',
                  params: { key: first.normalize('NFKC').toLocaleLowerCase('en') },
                });
              }}
            />
            <Row
              icon={ShareNetwork}
              label={t('menu.share')}
              onPress={() => {
                close();
                void Share.share({
                  message: `${track.title} · ${track.artist}\n${shareUrl.track(track.id)}`,
                });
              }}
            />
            <Row
              icon={PaperPlaneTilt}
              label={t('menu.suggest')}
              onPress={() => {
                close();
                if (requireAuth('friends')) suggest(track);
              }}
            />
            {inJam ? (
              <Row
                icon={Waveform}
                label={t('menu.addToJam')}
                onPress={async () => {
                  close();
                  try {
                    await jams.addSong(track);
                    toast(t('jam.addedToQueue'));
                  } catch (err) {
                    toast(errorMessage(err));
                  }
                }}
              />
            ) : null}
            <Row
              icon={Flag}
              label={t('menu.report')}
              onPress={() => {
                close();
                report(track);
              }}
            />
            {playlistId ? (
              <Row
                icon={MinusCircle}
                color={colors.danger}
                label={t('lib.removeFromPlaylist')}
                onPress={async () => {
                  close();
                  try {
                    await libraryApi(api).removeFromPlaylist(playlistId, track.id);
                    toast(t('lib.removedFromPlaylist'));
                    void queryClient.invalidateQueries({ queryKey: ['playlists'] });
                  } catch (err) {
                    toast(errorMessage(err));
                  }
                }}
              />
            ) : null}
          </ScrollView>
        </View>
      ) : null}
    </Sheet>
  );
}
