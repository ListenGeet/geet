import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { create } from 'zustand';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePlayerStore } from '@/player/store';
import { colors, layout, motion, radii } from '@/theme';
import { T } from './Text';

interface ToastState {
  id: number;
  message: string | null;
  action: { label: string; run: () => void } | null;
  show: (message: string, action?: { label: string; run: () => void }) => void;
  hide: () => void;
}

/** One at a time; the newest replaces the older one (doc 03). */
export const useToast = create<ToastState>((set) => ({
  id: 0,
  message: null,
  action: null,
  show: (message, action) => set((s) => ({ id: s.id + 1, message, action: action ?? null })),
  hide: () => set({ message: null, action: null }),
}));

export const toast = (message: string, action?: { label: string; run: () => void }) =>
  useToast.getState().show(message, action);

/** Rendered once at the root. `bottomOffset` clears the tab bar and mini player. */
export function ToastHost({ bottomOffset = 0 }: { bottomOffset?: number }) {
  const { id, message, action, hide } = useToast();
  const insets = useSafeAreaInsets();
  const hasMini = usePlayerStore((s) => !!s.queue.current);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(hide, motion.toast);
    return () => clearTimeout(timer);
  }, [id, message, hide]);
  if (!message) return null;
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom:
          insets.bottom + layout.tabBar + (hasMini ? layout.miniPlayer : 0) + bottomOffset + 16,
        alignItems: 'center',
      }}
    >
      <View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={{
          maxWidth: 360,
          marginHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 16,
          backgroundColor: colors.text,
          borderRadius: radii.toast,
          paddingHorizontal: 16,
          paddingVertical: 12,
        }}
      >
        <T
          variant="body"
          color={colors.onAccent}
          style={{ fontFamily: 'Inter-500', fontSize: 14, lineHeight: 20, flexShrink: 1 }}
        >
          {message}
        </T>
        {action ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              action.run();
              hide();
            }}
            hitSlop={12}
          >
            <T variant="button" color={colors.onAccent} style={{ textDecorationLine: 'underline' }}>
              {action.label}
            </T>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
