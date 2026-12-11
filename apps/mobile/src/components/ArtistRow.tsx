import { FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import type { ArtistCard } from '@/api';
import { useLocale } from '@/i18n';
import { layout } from '@/theme';
import { CoverCard } from './CoverCard';

/** Horizontal row of circular artist cards. The cover is the artist image or their top song's cover. */
export function ArtistCards({ artists }: { artists: ArtistCard[] }) {
  const router = useRouter();
  const { t } = useLocale();
  return (
    <FlatList
      horizontal
      showsHorizontalScrollIndicator={false}
      data={artists}
      keyExtractor={(a) => a.artistKey}
      contentContainerStyle={{ paddingHorizontal: layout.gutter, gap: 12 }}
      renderItem={({ item }) => (
        <CoverCard
          circle
          title={item.artist}
          subtitle={t('artist.label')}
          coverUrl={item.imageUrl ?? item.coverUrl}
          onPress={() =>
            router.push({ pathname: '/artist/[key]', params: { key: item.artistKey } })
          }
        />
      )}
    />
  );
}
