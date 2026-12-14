import type { ComponentType, ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { colors } from '@/theme';
import { Icon } from './Icon';
import { T } from './Text';

type Glyph = ComponentType<{ size?: number; color?: string; weight?: 'regular' | 'fill' | 'bold' }>;

/** Sheet menu row: 48 high, icon + label (same look as the track menu rows). */
export function MenuRow({
  icon,
  label,
  onPress,
  destructive,
  disabled,
}: {
  icon: Glyph;
  label: string;
  onPress: () => void;
  destructive?: boolean;
  disabled?: boolean;
}) {
  const color = destructive ? colors.danger : disabled ? colors.text3 : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        height: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        paddingHorizontal: 24,
        backgroundColor: pressed ? colors.raised : 'transparent',
      })}
    >
      <Icon as={icon} color={color} />
      <T variant="rowTitle" color={color}>
        {label}
      </T>
    </Pressable>
  );
}

export const Menu = ({ children }: { children: ReactNode }) => <View>{children}</View>;
