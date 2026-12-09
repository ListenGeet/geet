import type { ComponentType, ReactNode } from 'react';
import { Pressable } from 'react-native';
import { colors, layout } from '@/theme';
import { Icon } from './Icon';

interface Props {
  icon?: ComponentType<{ size?: number; color?: string; weight?: 'regular' | 'fill' | 'bold' }>;
  children?: ReactNode;
  label: string;
  onPress: () => void;
  active?: boolean;
  color?: string;
  size?: number;
  disabled?: boolean;
}

/** 44 px touch target, 24 px glyph. Always has an accessibility label. */
export function IconButton({
  icon,
  children,
  label,
  onPress,
  active,
  color = colors.text,
  size = 24,
  disabled,
}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!active, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: layout.minTouch,
        height: layout.minTouch,
        borderRadius: layout.minTouch / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? colors.raised : 'transparent',
        opacity: disabled ? 0.4 : 1,
      })}
    >
      {children ?? (icon ? <Icon as={icon} size={size} color={color} active={active} /> : null)}
    </Pressable>
  );
}
