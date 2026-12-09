import type { ComponentType } from 'react';
import { Pressable, Share, View } from 'react-native';
import { ShareNetwork, User } from 'phosphor-react-native';
import { create } from 'zustand';
import { useRouter } from 'expo-router';
import type { Track } from '@/api';
import { useLocale } from '@/i18n';
import { shareUrl } from '@/lib/links';
import { colors } from '@/theme';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { T } from './Text';

export const useTrackMenu = create<{
  track: Track | null;
  open: (t: Track) => void;
  close: () => void;
}>((set) => ({
  track: null,
  open: (track) => set({ track }),
  close: () => set({ track: null }),
}));

function Row({
  icon,
  label,
  onPress,
}: {
  icon: ComponentType<{ size?: number; color?: string; weight?: 'regular' | 'fill' | 'bold' }>;
  label: string;
  onPress: () => void;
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
      <Icon as={icon} />
      <T variant="rowTitle">{label}</T>
    </Pressable>
  );
}

/**
 * Track menu (doc 03). Phase 1 ships the items that need no account: Go to artist and Share.
 * Add to queue / playlist / favourite / download / suggest / jam / report land with their phases,
 * in the doc order, with the guest gate on items 3, 5, 6, 8 and 9.
 */
export function TrackMenuHost() {
  const { track, close } = useTrackMenu();
  const { t } = useLocale();
  const router = useRouter();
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
        </View>
      ) : null}
    </Sheet>
  );
}
