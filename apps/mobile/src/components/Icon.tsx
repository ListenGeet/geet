import type { ComponentType } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';
import { colors } from '@/theme';

type PhosphorIcon = ComponentType<{
  size?: number;
  color?: string;
  weight?: 'regular' | 'fill' | 'bold';
}>;

/** One icon family (Phosphor): regular, and fill for the active/on state (doc 01). */
export function Icon({
  as: Glyph,
  size = 24,
  color = colors.text,
  active = false,
}: {
  as: PhosphorIcon;
  size?: number;
  color?: string;
  active?: boolean;
}) {
  return <Glyph size={size} color={color} weight={active ? 'fill' : 'regular'} />;
}

/** The Ask Geet glyph: five small bars inside a speech-bubble outline (not sparkles). */
export function AskGlyph({
  size = 24,
  color = colors.text,
  active = false,
}: {
  size?: number;
  color?: string;
  active?: boolean;
}) {
  const bars: [number, number, number][] = [
    [7, 9.5, 5],
    [10, 8, 8],
    [13, 6.5, 11],
    [16, 8, 8],
    [19, 9.5, 5],
  ];
  const barColor = active ? colors.bg : color;
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 26 26"
      accessibilityElementsHidden
      importantForAccessibility="no"
    >
      <Path
        d="M5 3.5h16a2.5 2.5 0 0 1 2.5 2.5v10a2.5 2.5 0 0 1-2.5 2.5h-6.2L9 23v-4.5H5A2.5 2.5 0 0 1 2.5 16V6A2.5 2.5 0 0 1 5 3.5Z"
        fill={active ? color : 'none'}
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {bars.map(([x, y, h]) => (
        <Rect key={x} x={x - 0.9} y={y + 1.5} width={1.8} height={h} rx={0.9} fill={barColor} />
      ))}
    </Svg>
  );
}
