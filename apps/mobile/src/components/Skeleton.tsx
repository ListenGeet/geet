import { useEffect, useRef } from 'react';
import { Animated, View, type ViewStyle } from 'react-native';
import { colors, layout, motion, radii } from '@/theme';
import { useReduceMotion } from '@/lib/useReduceMotion';

/** Static `surface` blocks with a 1.2 s opacity pulse 0.6 ↔ 1. No shimmer (doc 03). */
export function Pulse({ style }: { style?: ViewStyle }) {
  const reduce = useReduceMotion();
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduce) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, {
          toValue: 0.6,
          duration: motion.skeletonPulse / 2,
          useNativeDriver: true,
        }),
        Animated.timing(v, {
          toValue: 1,
          duration: motion.skeletonPulse / 2,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduce, v]);
  return <Animated.View style={[{ backgroundColor: colors.surface, opacity: v }, style]} />;
}

export function TrackRowSkeleton() {
  return (
    <View
      style={{
        height: 56,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: layout.gutter,
        gap: 12,
      }}
    >
      <Pulse style={{ width: 48, height: 48, borderRadius: radii.cover }} />
      <View style={{ flex: 1, gap: 8 }}>
        <Pulse style={{ width: '60%', height: 12, borderRadius: 6 }} />
        <Pulse style={{ width: '35%', height: 10, borderRadius: 5 }} />
      </View>
    </View>
  );
}

/** At least six rows, matching the real layout (doc 10). */
export function LoadingRows({ count = 6 }: { count?: number }) {
  return (
    <View accessibilityLabel="Loading" accessibilityRole="progressbar">
      {Array.from({ length: count }, (_, i) => (
        <TrackRowSkeleton key={i} />
      ))}
    </View>
  );
}

export function LoadingCards({ count = 4 }: { count?: number }) {
  return (
    <View
      style={{ flexDirection: 'row', gap: 12, paddingHorizontal: layout.gutter }}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
    >
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ width: 148, gap: 8 }}>
          <Pulse style={{ width: 148, height: 148, borderRadius: radii.cover }} />
          <Pulse style={{ width: 110, height: 12, borderRadius: 6 }} />
        </View>
      ))}
    </View>
  );
}
