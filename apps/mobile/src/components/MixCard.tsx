import { Pressable, View } from 'react-native';
import type { Track } from '@/api';
import { colors } from '@/theme';
import { Cover } from './Cover';
import { T } from './Text';

/** Mix card: 2x2 cover collage with a yellow number badge top-left (doc 03). */
export function MixCard({
  name,
  tracks,
  onPress,
}: {
  name: string;
  tracks: Track[];
  onPress: () => void;
}) {
  const number = /\d+/.exec(name)?.[0];
  const quad = [0, 1, 2, 3].map((i) => tracks[i % Math.max(tracks.length, 1)]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${tracks.length}`}
      onPress={onPress}
      style={({ pressed }) => ({ width: 148, transform: [{ scale: pressed ? 0.98 : 1 }] })}
    >
      <View
        style={{
          width: 148,
          height: 148,
          flexDirection: 'row',
          flexWrap: 'wrap',
          borderRadius: 6,
          overflow: 'hidden',
        }}
      >
        {quad.map((track, i) => (
          <Cover key={i} uri={track?.coverUrl} title={track?.title ?? name} size={74} />
        ))}
        {number ? (
          <View
            style={{
              position: 'absolute',
              top: 8,
              left: 8,
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: colors.accent,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <T
              variant="h2"
              color={colors.onAccent}
              style={{ fontFamily: 'Outfit-800', fontSize: 15, lineHeight: 20 }}
            >
              {number}
            </T>
          </View>
        ) : null}
      </View>
      <T variant="rowTitle" numberOfLines={1} style={{ marginTop: 8, fontSize: 14 }}>
        {name}
      </T>
    </Pressable>
  );
}
