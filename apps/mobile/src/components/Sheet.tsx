import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Dimensions, Easing, Modal, PanResponder, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, motion, radii } from '@/theme';
import { useReduceMotion } from '@/lib/useReduceMotion';
import { ToastHost } from './Toast';

/**
 * Bottom sheet (doc 03): `surface`, 20 px top radius, 36x4 handle, scrim rgba(0,0,0,.6).
 * Swipe down or tap the scrim to close. 240 ms slide; with reduce-motion it fades in 120 ms.
 */
export function Sheet({
  open,
  onClose,
  children,
  label,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  label: string;
}) {
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const height = Dimensions.get('window').height;
  const progress = useRef(new Animated.Value(0)).current; // 0 closed, 1 open
  const drag = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
      drag.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration: reduce ? motion.state : motion.sheet,
        easing: Easing.bezier(...motion.sheetBezier),
        useNativeDriver: true,
      }).start();
    } else if (mounted) {
      Animated.timing(progress, {
        toValue: 0,
        duration: reduce ? motion.state : 180,
        useNativeDriver: true,
      }).start(() => setMounted(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => drag.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > 90 || g.vy > 0.8) onClose();
        else
          Animated.timing(drag, {
            toValue: 0,
            duration: motion.state,
            useNativeDriver: true,
          }).start();
      },
    }),
  ).current;

  if (!mounted) return null;
  const translateY = Animated.add(
    progress.interpolate({ inputRange: [0, 1], outputRange: [reduce ? 0 : height * 0.5, 0] }),
    drag,
  );
  return (
    <Modal
      visible
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <Animated.View style={{ flex: 1, backgroundColor: colors.scrim, opacity: progress }}>
        <Pressable
          style={{ flex: 1 }}
          onPress={onClose}
          accessibilityLabel="Close"
          accessibilityRole="button"
        />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal
        accessibilityLabel={label}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: colors.surface,
          borderTopLeftRadius: radii.sheet,
          borderTopRightRadius: radii.sheet,
          paddingBottom: insets.bottom + 16,
          opacity: reduce ? progress : 1,
          transform: [{ translateY }],
        }}
      >
        <View {...pan.panHandlers} style={{ alignItems: 'center', paddingVertical: 12 }}>
          <View
            style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: colors.lineStrong }}
          />
        </View>
        {children}
      </Animated.View>
      {/* A modal covers the root toast, so errors raised from a sheet are repeated here. */}
      <ToastHost />
    </Modal>
  );
}
