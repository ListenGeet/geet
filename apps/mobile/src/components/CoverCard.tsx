import { Pressable, View } from 'react-native';
import { colors } from '@/theme';
import { Cover } from './Cover';
import { T } from './Text';

/** Carousel card: cover 148, title (2 lines max) and subtitle below. No card background. */
export function CoverCard({
  title,
  subtitle,
  coverUrl,
  onPress,
  circle,
  label,
}: {
  title: string;
  subtitle?: string;
  coverUrl?: string | null;
  onPress: () => void;
  circle?: boolean;
  label?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? `${title}${subtitle ? `, ${subtitle}` : ''}`}
      onPress={onPress}
      style={({ pressed }) => ({ width: 148, transform: [{ scale: pressed ? 0.98 : 1 }] })}
    >
      <Cover uri={coverUrl} title={title} size={148} circle={circle} />
      <View style={{ marginTop: 8, alignItems: circle ? 'center' : 'flex-start' }}>
        <T
          variant="rowTitle"
          numberOfLines={2}
          style={{ fontSize: 14, lineHeight: 18, textAlign: circle ? 'center' : 'left' }}
        >
          {title}
        </T>
        {subtitle ? (
          <T variant="meta" color={colors.text2} numberOfLines={1}>
            {subtitle}
          </T>
        ) : null}
      </View>
    </Pressable>
  );
}
