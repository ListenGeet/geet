import { Pressable } from 'react-native';
import { Pause, Play } from 'phosphor-react-native';
import { colors } from '@/theme';
import { Equalizer } from './Equalizer';
import { Icon } from './Icon';

/** White circle, black glyph. Stalled over 800 ms (or loading): the 24 px equalizer replaces the triangle. */
export function PlayButton({
  size,
  playing,
  busy,
  onPress,
  label,
}: {
  size: number;
  playing: boolean;
  busy: boolean;
  onPress: () => void;
  label: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy }}
      onPress={onPress}
      hitSlop={size < 44 ? (44 - size) / 2 : 0}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.text,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale: pressed ? 0.96 : 1 }],
      })}
    >
      {busy ? (
        <Equalizer size={size >= 64 ? 28 : 20} color={colors.onAccent} />
      ) : (
        <Icon as={playing ? Pause : Play} active color={colors.onAccent} size={size * 0.45} />
      )}
    </Pressable>
  );
}
