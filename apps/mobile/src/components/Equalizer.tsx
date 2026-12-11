import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { colors, motion } from '@/theme';
import { useReduceMotion } from '@/lib/useReduceMotion';

const PEAKS = [0.55, 0.9, 0.7, 1, 0.6];

/**
 * Five 3 px pill bars, staggered 120 ms, 900 ms loop (doc 01/03). Sizes 14 inline, 24 buffering,
 * 48 empty/loading. With reduce-motion the bars freeze at mid height.
 */
export function Equalizer({
  size = 24,
  color = colors.accent,
  playing = true,
}: {
  size?: number;
  color?: string;
  playing?: boolean;
}) {
  const reduce = useReduceMotion();
  const anims = useRef(PEAKS.map(() => new Animated.Value(0.5))).current;
  const animate = playing && !reduce;
  useEffect(() => {
    if (!animate) {
      anims.forEach((a) => a.setValue(0.55));
      return;
    }
    const loops = anims.map((a, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 120),
          Animated.timing(a, {
            toValue: PEAKS[i] ?? 1,
            duration: motion.equalizerLoop / 2,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(a, {
            toValue: 0.2,
            duration: motion.equalizerLoop / 2,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [animate, anims]);
  const barW = Math.max(2, Math.round(size / 8));
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
      }}
    >
      {anims.map((a, i) => (
        <Animated.View
          key={i}
          style={{
            width: barW,
            height: size,
            borderRadius: barW,
            backgroundColor: color,
            transform: [{ scaleY: a }],
            transformOrigin: 'bottom',
          }}
        />
      ))}
    </View>
  );
}
