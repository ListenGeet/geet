import { useRef, useState, type ReactNode } from 'react';
import { Animated, PanResponder, View } from 'react-native';
import { DotsSixVertical } from 'phosphor-react-native';
import { colors, layout } from '@/theme';
import { Icon } from './Icon';

export const REORDER_ROW = 56;

/**
 * A row with a drag handle (fixed 56 px height, drop index from finger travel) used by the playlist
 * editor. The handle also exposes increment/decrement accessibility actions to move by one.
 */
export function ReorderRow({
  index,
  count,
  onMove,
  label,
  children,
}: {
  index: number;
  count: number;
  onMove: (to: number) => void;
  label: string;
  children: ReactNode;
}) {
  const y = useRef(new Animated.Value(0)).current;
  const [dragging, setDragging] = useState(false);
  const latest = useRef({ index, count, onMove });
  latest.current = { index, count, onMove };
  const handle = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => setDragging(true),
      onPanResponderMove: (_, g) => y.setValue(g.dy),
      onPanResponderRelease: (_, g) => {
        const { index: i, count: n, onMove: move } = latest.current;
        const to = Math.max(0, Math.min(n - 1, i + Math.round(g.dy / REORDER_ROW)));
        y.setValue(0);
        setDragging(false);
        if (to !== i) move(to);
      },
      onPanResponderTerminate: () => {
        y.setValue(0);
        setDragging(false);
      },
    }),
  ).current;
  return (
    <Animated.View
      style={{
        height: REORDER_ROW,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingLeft: layout.gutter,
        backgroundColor: dragging ? colors.raised : colors.bg,
        transform: [{ translateY: y }],
        zIndex: dragging ? 5 : 0,
      }}
    >
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {children}
      </View>
      <View
        {...handle.panHandlers}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) =>
          onMove(
            e.nativeEvent.actionName === 'increment'
              ? Math.min(count - 1, index + 1)
              : Math.max(0, index - 1),
          )
        }
        style={{
          width: layout.minTouch,
          height: REORDER_ROW,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon as={DotsSixVertical} color={colors.text2} />
      </View>
    </Animated.View>
  );
}
