import { Pressable, View } from 'react-native';
import { DotsThree } from 'phosphor-react-native';
import type { Track } from '@/api';
import { useLocale } from '@/i18n';
import { formatDuration } from '@/lib/format';
import { colors, layout } from '@/theme';
import { Cover } from './Cover';
import { Equalizer } from './Equalizer';
import { IconButton } from './IconButton';
import { T } from './Text';

/**
 * Track row, 56 high: [cover 48] [title / artist] [duration] [more]. Title is yellow for the
 * current track (with the 14 px equalizer). Tap plays the track in its context list.
 */
export function TrackRow({
  track,
  index,
  current,
  playing,
  onPress,
  onMore,
}: {
  track: Track;
  /** 1-based rank shown for ranked lists (Popular this week). */
  index?: number;
  current?: boolean;
  playing?: boolean;
  onPress: () => void;
  onMore: () => void;
}) {
  const { t } = useLocale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('a11y.playTrack', { title: track.title, artist: track.artist })}
      onPress={onPress}
      style={({ pressed }) => ({
        height: 56,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: layout.gutter,
        gap: 12,
        backgroundColor: pressed ? colors.raised : 'transparent',
      })}
    >
      {index !== undefined ? (
        <View style={{ width: 20, alignItems: 'center' }}>
          {current ? (
            <Equalizer size={14} playing={playing} />
          ) : (
            <T variant="meta" color={colors.text2} style={{ fontVariant: ['tabular-nums'] }}>
              {index}
            </T>
          )}
        </View>
      ) : null}
      <Cover uri={track.coverUrl} title={track.title} size={48} />
      <View style={{ flex: 1 }}>
        <T variant="rowTitle" color={current ? colors.accent : colors.text} numberOfLines={1}>
          {track.title}
        </T>
        <T variant="meta" color={colors.text2} numberOfLines={1}>
          {track.artist}
        </T>
      </View>
      {track.durationMs ? (
        <T variant="meta" color={colors.text2} style={{ fontVariant: ['tabular-nums'] }}>
          {formatDuration(track.durationMs)}
        </T>
      ) : null}
      <IconButton
        icon={DotsThree}
        label={t('a11y.openMenu', { title: track.title })}
        onPress={onMore}
      />
    </Pressable>
  );
}
