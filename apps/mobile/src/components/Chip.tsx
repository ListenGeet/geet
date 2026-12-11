import { Pressable } from 'react-native';
import { colors, radii } from '@/theme';
import { T } from './Text';

/** Pill 36 high, surface fill; selected = accent fill, black text. 44 pt touch target via hitSlop. */
export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={{ top: 4, bottom: 4 }}
      style={{
        height: 36,
        paddingHorizontal: 16,
        borderRadius: radii.pill,
        justifyContent: 'center',
        backgroundColor: selected ? colors.accent : colors.surface,
      }}
    >
      <T
        variant="body"
        color={selected ? colors.onAccent : colors.text}
        style={{ fontSize: 14, lineHeight: 20 }}
      >
        {label}
      </T>
    </Pressable>
  );
}
