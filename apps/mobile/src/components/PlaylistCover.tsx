import { View } from 'react-native';
import type { Track } from '@/api';
import { colors, radii } from '@/theme';
import { Cover } from './Cover';

/** 2x2 collage of the first four covers; one cover if there is only one; duotone fallback if none. */
export function PlaylistCover({
  tracks,
  size,
  title,
}: {
  tracks: Track[];
  size: number;
  title: string;
}) {
  if (tracks.length < 4)
    return <Cover uri={tracks[0]?.coverUrl} title={tracks[0]?.title ?? title} size={size} />;
  const half = size / 2;
  return (
    <View
      style={{
        width: size,
        height: size,
        flexDirection: 'row',
        flexWrap: 'wrap',
        borderRadius: radii.cover,
        overflow: 'hidden',
        backgroundColor: colors.surface,
      }}
    >
      {tracks.slice(0, 4).map((t, i) => (
        <Cover key={i} uri={t.coverUrl} title={t.title} size={half} />
      ))}
    </View>
  );
}
