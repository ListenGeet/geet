import { View } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Rect } from 'react-native-svg';
import { assetUrl } from '@/api';
import { duotoneFor } from '@/lib/cover';
import { colors, radii } from '@/theme';

/**
 * Square cover, 6 px radius, `surface` while loading, 120 ms fade-in. No art: duotone fallback
 * chosen by hashing the title, with the logo's five bars. Decorative, so hidden from screen readers.
 */
export function Cover({
  uri,
  title,
  size,
  circle,
}: {
  uri?: string | null;
  title: string;
  size: number;
  circle?: boolean;
}) {
  const url = assetUrl(uri);
  const radius = circle ? size / 2 : radii.cover;
  if (!url) return <FallbackCover title={title} size={size} radius={radius} />;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        backgroundColor: colors.surface,
        overflow: 'hidden',
      }}
    >
      <Image
        source={{ uri: url }}
        style={{ width: size, height: size }}
        contentFit="cover"
        transition={120}
        recyclingKey={url}
      />
    </View>
  );
}

function FallbackCover({ title, size, radius }: { title: string; size: number; radius: number }) {
  const [a, b] = duotoneFor(title);
  const unit = size / 12;
  const heights = [3, 5, 8, 5, 3];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        overflow: 'hidden',
        backgroundColor: a,
      }}
    >
      <Svg width={size} height={size}>
        <Rect x={0} y={size / 2} width={size} height={size / 2} fill={b} />
        {heights.map((h, i) => (
          <Rect
            key={i}
            x={size / 2 - unit * 3.5 + i * unit * 1.5}
            y={size / 2 - (h * unit) / 2}
            width={unit}
            height={h * unit}
            rx={unit / 2}
            fill={colors.accent}
            opacity={0.85}
          />
        ))}
      </Svg>
    </View>
  );
}
