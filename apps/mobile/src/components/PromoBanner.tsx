import { FlatList, Linking, Pressable, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useRouter } from 'expo-router';
import type { Promo } from '@/api';
import { routeForWebPath } from '@/lib/links';
import { colors, layout, radii } from '@/theme';
import { Button } from './Button';
import { T } from './Text';

/** Promo banner: 16:7 on phone, image from the API, text over one functional bottom scrim (doc 01/04). */
export function PromoBanner({ promos }: { promos: Promo[] }) {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const w = width - layout.gutter * 2;
  const h = Math.round((w * 7) / 16);
  const open = (link: string) => {
    const href = routeForWebPath(link);
    if (href) router.push(href as never);
    else if (/^https:\/\//i.test(link)) void Linking.openURL(link);
  };
  return (
    <FlatList
      horizontal
      data={promos}
      keyExtractor={(p) => p.id}
      snapToInterval={w + 12}
      decelerationRate="fast"
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: layout.gutter, gap: 12 }}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${item.kicker}. ${item.title}. ${item.buttonLabel}`}
          onPress={() => open(item.link)}
          style={{
            width: w,
            height: h,
            borderRadius: radii.cover,
            overflow: 'hidden',
            backgroundColor: colors.surface,
          }}
        >
          <Image
            source={{ uri: item.imageUrl }}
            style={{ width: w, height: h }}
            contentFit="cover"
            transition={120}
          />
          <Svg width={w} height={h} style={{ position: 'absolute' }}>
            <Defs>
              <LinearGradient id="scrim" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0.35" stopColor="#000" stopOpacity={0} />
                <Stop offset="1" stopColor="#000" stopOpacity={0.85} />
              </LinearGradient>
            </Defs>
            <Rect width={w} height={h} fill="url(#scrim)" />
          </Svg>
          <View style={{ position: 'absolute', left: 16, right: 16, bottom: 14, gap: 4 }}>
            <T variant="caption" color={colors.accent}>
              {item.kicker}
            </T>
            <T variant="h2" numberOfLines={2}>
              {item.title}
            </T>
            <View style={{ alignSelf: 'flex-start', marginTop: 4 }}>
              <Button label={item.buttonLabel} small onPress={() => open(item.link)} />
            </View>
          </View>
        </Pressable>
      )}
    />
  );
}
