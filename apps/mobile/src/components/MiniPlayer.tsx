import { useRef } from 'react';
import { PanResponder, Pressable, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useLocale } from '@/i18n';
import * as engine from '@/player/engine';
import { usePlayerStore } from '@/player/store';
import { colors, layout } from '@/theme';
import { Cover } from './Cover';
import { HeartButton } from './HeartButton';
import { PlayButton } from './PlayButton';
import { T } from './Text';

/**
 * Persistent mini player (64 px) above the tab bar. Tap opens the full player; swipe left or
 * right for next or previous; a 2 px yellow progress line runs along the top edge.
 */
export function MiniPlayer() {
  const track = usePlayerStore((s) => s.queue.current);
  const playing = usePlayerStore((s) => s.playing);
  const busy = usePlayerStore((s) => s.buffering || s.loading);
  const frac = usePlayerStore((s) =>
    s.durationMs > 0 ? Math.min(1, s.positionMs / s.durationMs) : 0,
  );
  const isPreview = usePlayerStore((s) => s.isPreview);
  const { t } = useLocale();
  const router = useRouter();
  const swipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderRelease: (_, g) => {
        if (g.dx < -60) void engine.next();
        else if (g.dx > 60) void engine.previous();
      },
    }),
  ).current;
  if (!track) return null;
  return (
    <View
      {...swipe.panHandlers}
      style={{ height: layout.miniPlayer, backgroundColor: colors.surface }}
    >
      <View style={{ height: 2, backgroundColor: colors.line }}>
        <View style={{ height: 2, width: `${frac * 100}%`, backgroundColor: colors.accent }} />
      </View>
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: 8,
          paddingRight: 8,
          gap: 12,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${track.title}, ${track.artist}`}
          accessibilityHint="Opens the player"
          onPress={() => router.push('/player')}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}
        >
          <Cover uri={track.coverUrl} title={track.title} size={48} />
          <View style={{ flex: 1 }}>
            <T variant="rowTitle" numberOfLines={1}>
              {track.title}
            </T>
            <T variant="meta" color={colors.text2} numberOfLines={1}>
              {isPreview ? `${track.artist} · ${t('player.preview')}` : track.artist}
            </T>
          </View>
        </Pressable>
        <HeartButton track={track} />
        <PlayButton
          size={40}
          playing={playing}
          busy={busy}
          label={playing ? t('action.pause') : t('action.play')}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            void engine.toggle();
          }}
        />
      </View>
    </View>
  );
}
