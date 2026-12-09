import { Children, type ReactNode } from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';
import { colors, shouldUppercase, textStyle, type Variant } from '@/theme';

interface Props extends TextProps {
  variant?: Variant;
  color?: string;
  children?: ReactNode;
}

const sampleOf = (children: ReactNode): string =>
  Children.toArray(children)
    .map((c) => (typeof c === 'string' || typeof c === 'number' ? String(c) : ''))
    .join('');

/** Picks Outfit/Inter or the Noto script font from the text itself (Indic rules in typography). */
export function T({ variant = 'body', color = colors.text, style, children, ...rest }: Props) {
  const sample = sampleOf(children);
  const upper: TextStyle = shouldUppercase(variant, sample) ? { textTransform: 'uppercase' } : {};
  return (
    <Text
      maxFontSizeMultiplier={1.4}
      {...rest}
      style={[textStyle(variant, sample), { color }, upper, style]}
    >
      {children}
    </Text>
  );
}
