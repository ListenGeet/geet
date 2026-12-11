import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, layout, radii } from '@/theme';
import { Equalizer } from './Equalizer';
import { T } from './Text';

export type ButtonKind = 'primary' | 'secondary' | 'text' | 'destructive';

interface Props {
  label: string;
  onPress: () => void;
  kind?: ButtonKind;
  small?: boolean;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/** Doc 03 buttons: pill, 44 high (36 small, still a 44 touch target), loading swaps label for the equalizer. */
export function Button({
  label,
  onPress,
  kind = 'primary',
  small,
  loading,
  disabled,
  style,
  accessibilityLabel,
}: Props) {
  const isDisabled = disabled || loading;
  const fg =
    kind === 'primary' ? colors.onAccent : kind === 'destructive' ? colors.danger : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      onPress={onPress}
      hitSlop={small ? { top: 4, bottom: 4 } : undefined}
      style={({ pressed }) => [
        {
          minHeight: small ? 36 : layout.minTouch,
          paddingHorizontal: 20,
          borderRadius: radii.pill,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          backgroundColor:
            kind === 'primary' ? (pressed ? colors.accentPress : colors.accent) : 'transparent',
          borderWidth: kind === 'secondary' || kind === 'destructive' ? 1 : 0,
          borderColor: kind === 'destructive' ? colors.danger : colors.outline,
          opacity: isDisabled && !loading ? 0.4 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      {loading ? (
        <View style={{ height: 20, justifyContent: 'center' }}>
          <Equalizer size={20} color={fg} />
        </View>
      ) : (
        <T
          variant="button"
          color={fg}
          style={kind === 'text' ? { color: colors.text2 } : undefined}
        >
          {label}
        </T>
      )}
      {/* Keeps the width locked while loading: invisible label sets the size. */}
      {loading ? (
        <T variant="button" style={{ position: 'absolute', opacity: 0 }}>
          {label}
        </T>
      ) : null}
    </Pressable>
  );
}
