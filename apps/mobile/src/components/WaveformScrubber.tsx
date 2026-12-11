import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, View, type LayoutChangeEvent } from 'react-native';
import { useLocale } from '@/i18n';
import { formatDuration } from '@/lib/format';
import { useReduceMotion } from '@/lib/useReduceMotion';
import { barHeights, BAR_COUNT } from '@/player/waveform';
import { colors, radii } from '@/theme';
import { T } from './Text';

const BAR_W = 3;
const MAX_H = 40;

/**
 * Bar scrubber (doc 06): 64 pill bars from the track's real waveform peaks, 3 px wide, 20-100 % of
 * 40 px. Played bars are yellow, unplayed `line-strong`. Tap or drag to seek; a time bubble shows
 * while dragging. In the last 5 s of a preview the final bars pulse. Adjustable for screen readers.
 */
export function WaveformScrubber({
  trackId,
  waveform,
  positionMs,
  durationMs,
  previewEnding,
  onSeek,
}: {
  trackId: string;
  waveform?: number[] | null;
  positionMs: number;
  durationMs: number;
  previewEnding: boolean;
  onSeek: (ms: number) => void;
}) {
  const { t } = useLocale();
  const reduce = useReduceMotion();
  const { bars, synthetic } = useMemo(() => barHeights(waveform, trackId), [waveform, trackId]);
  const [width, setWidth] = useState(0);
  const [dragFrac, setDragFrac] = useState<number | null>(null);
  const widthRef = useRef(0);
  const durRef = useRef(durationMs);
  durRef.current = durationMs;
  const seekRef = useRef(onSeek);
  seekRef.current = onSeek;
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!previewEnding || reduce) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.35, duration: 450, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 450, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [previewEnding, reduce, pulse]);

  const fracAt = (x: number) => Math.max(0, Math.min(1, x / Math.max(1, widthRef.current)));
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => setDragFrac(fracAt(e.nativeEvent.locationX)),
      onPanResponderMove: (e) => setDragFrac(fracAt(e.nativeEvent.locationX)),
      onPanResponderRelease: (e) => {
        seekRef.current(fracAt(e.nativeEvent.locationX) * durRef.current);
        setDragFrac(null);
      },
      onPanResponderTerminate: () => setDragFrac(null),
    }),
  ).current;

  const onLayout = (e: LayoutChangeEvent) => {
    widthRef.current = e.nativeEvent.layout.width;
    setWidth(e.nativeEvent.layout.width);
  };
  const frac = dragFrac ?? (durationMs > 0 ? Math.min(1, positionMs / durationMs) : 0);
  const playedBars = Math.round(frac * BAR_COUNT);
  const gap = width > 0 ? Math.max(1, (width - BAR_W * BAR_COUNT) / (BAR_COUNT - 1)) : 3;
  const shownMs = dragFrac !== null ? dragFrac * durationMs : positionMs;
  const label = `${formatDuration(positionMs) || '0:00'}, ${formatDuration(durationMs) || '0:00'}`;

  return (
    <View>
      <View style={{ height: 22, justifyContent: 'flex-end' }}>
        {dragFrac !== null ? (
          <View
            style={{
              position: 'absolute',
              left: Math.max(0, Math.min(width - 48, dragFrac * width - 24)),
              width: 48,
              alignItems: 'center',
              backgroundColor: colors.raised,
              borderRadius: radii.input,
              paddingVertical: 2,
            }}
          >
            <T variant="meta" style={{ fontVariant: ['tabular-nums'] }}>
              {formatDuration(shownMs) || '0:00'}
            </T>
          </View>
        ) : previewEnding ? (
          <T variant="meta" color={colors.accent} style={{ textAlign: 'right' }}>
            {t('player.previewEnds')}
          </T>
        ) : null}
      </View>
      <View
        {...pan.panHandlers}
        onLayout={onLayout}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={t('player.seekBar')}
        accessibilityValue={{ text: label }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => {
          const step = e.nativeEvent.actionName === 'increment' ? 10_000 : -10_000;
          onSeek(Math.max(0, Math.min(durationMs, positionMs + step)));
        }}
        style={{
          height: MAX_H + 8,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {bars.map((h, i) => {
          const pulsing = previewEnding && i >= BAR_COUNT - 8;
          return (
            <Animated.View
              key={i}
              style={{
                width: BAR_W,
                height: Math.round(MAX_H * h),
                borderRadius: radii.pill,
                backgroundColor: i < playedBars ? colors.accent : colors.lineStrong,
                opacity: pulsing ? pulse : 1,
                marginRight: 0,
              }}
            />
          );
        })}
      </View>
      {synthetic ? <View accessibilityElementsHidden importantForAccessibility="no" /> : null}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
        <T
          variant="meta"
          color={colors.text2}
          style={{ fontSize: 12, fontVariant: ['tabular-nums'] }}
        >
          {formatDuration(shownMs) || '0:00'}
        </T>
        <T
          variant="meta"
          color={colors.text2}
          style={{ fontSize: 12, fontVariant: ['tabular-nums'] }}
        >
          −{formatDuration(Math.max(0, durationMs - shownMs)) || '0:00'}
        </T>
      </View>
      <View style={{ width: gap * 0 }} />
    </View>
  );
}
