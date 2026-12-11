import { View } from 'react-native';
import { Image } from 'expo-image';
import { hashString } from '@/lib/cover';
import { colors } from '@/theme';
import { T } from './Text';

/** Circle avatar: the Clerk image, else initials (Outfit 700) on a plum/midnight pair by id hash. */
export function Avatar({
  uri,
  name,
  id,
  size = 32,
}: {
  uri?: string | null;
  name?: string | null;
  id?: string;
  size?: number;
}) {
  const initials = (name ?? '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => Array.from(w)[0] ?? '')
    .join('')
    .toUpperCase();
  const bg = hashString(id ?? name ?? '') % 2 === 0 ? colors.plum : colors.midnight;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        overflow: 'hidden',
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size }} />
      ) : (
        <T variant="h2" style={{ fontSize: size * 0.4, lineHeight: size * 0.5 }}>
          {initials}
        </T>
      )}
    </View>
  );
}
