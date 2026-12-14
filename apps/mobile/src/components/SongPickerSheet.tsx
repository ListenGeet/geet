import { useEffect, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { catalogueApi, libraryApi, type Track } from '@/api';
import { useSession } from '@/auth';
import { useLocale } from '@/i18n';
import { usePlayerStore } from '@/player/store';
import { colors, radii } from '@/theme';
import { Chip } from './Chip';
import { EmptyState } from './EmptyState';
import { Sheet } from './Sheet';
import { LoadingRows } from './Skeleton';
import { T } from './Text';
import { useTrackMenu } from './TrackMenu';
import { TrackRow } from './TrackRow';
import { create } from 'zustand';

interface PickerState {
  open: boolean;
  title: string;
  /** Keep the sheet open after a pick (adding several songs to a jam). */
  multi: boolean;
  onPick: ((track: Track) => void | Promise<void>) | null;
  show: (o: {
    title: string;
    multi?: boolean;
    onPick: (track: Track) => void | Promise<void>;
  }) => void;
  close: () => void;
}
export const useSongPicker = create<PickerState>((set) => ({
  open: false,
  title: '',
  multi: false,
  onPick: null,
  show: (o) => set({ open: true, title: o.title, multi: !!o.multi, onPick: o.onPick }),
  close: () => set({ open: false }),
}));

type Tab = 'now' | 'favourites' | 'search';

/** One picker for "send a song in chat", "suggest a song" and "add to jam". */
export function SongPickerHost() {
  const { open, title, multi, onPick, close } = useSongPicker();
  const { t } = useLocale();
  const { api } = useSession();
  const current = usePlayerStore((s) => s.queue.current);
  const openMenu = useTrackMenu((s) => s.open);
  const [tab, setTab] = useState<Tab>('search');
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    if (open) {
      setTab(current ? 'now' : 'favourites');
      setQ('');
      setDebounced('');
    }
  }, [open, current]);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(id);
  }, [q]);

  const favourites = useQuery({
    queryKey: ['picker', 'favourites'],
    queryFn: async () =>
      (await libraryApi(api).favourites()).items
        .map((i) => i.tracks)
        .filter((x): x is Track => !!x),
    enabled: open && tab === 'favourites',
  });
  const search = useQuery({
    queryKey: ['picker', 'search', debounced],
    queryFn: () => catalogueApi(api).search(debounced, { type: 'songs' }),
    enabled: open && tab === 'search' && debounced.length >= 2,
  });

  const pick = async (track: Track) => {
    if (!multi) close();
    await onPick?.(track);
  };
  const rows: Track[] =
    tab === 'now'
      ? current
        ? [current]
        : []
      : tab === 'favourites'
        ? (favourites.data ?? [])
        : (search.data?.songs ?? []);
  const loading =
    (tab === 'favourites' && favourites.isLoading) || (tab === 'search' && search.isFetching);

  return (
    <Sheet open={open} onClose={close} label={title}>
      <View style={{ gap: 12, maxHeight: 560 }}>
        <T variant="h2" style={{ paddingHorizontal: 24 }}>
          {title}
        </T>
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 24 }}>
          {current ? (
            <Chip
              label={t('picker.nowPlaying')}
              selected={tab === 'now'}
              onPress={() => setTab('now')}
            />
          ) : null}
          <Chip
            label={t('picker.favourites')}
            selected={tab === 'favourites'}
            onPress={() => setTab('favourites')}
          />
          <Chip
            label={t('picker.search')}
            selected={tab === 'search'}
            onPress={() => setTab('search')}
          />
        </View>
        {tab === 'search' ? (
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={t('picker.searchPlaceholder')}
            placeholderTextColor={colors.text3}
            accessibilityLabel={t('picker.searchPlaceholder')}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            style={{
              marginHorizontal: 24,
              height: 44,
              borderRadius: radii.pill,
              backgroundColor: colors.raised,
              color: colors.text,
              paddingHorizontal: 16,
              fontFamily: 'Inter-400',
              fontSize: 16,
            }}
          />
        ) : null}
        <ScrollView keyboardShouldPersistTaps="handled">
          {loading ? (
            <LoadingRows count={4} />
          ) : rows.length === 0 ? (
            <EmptyState title={t(tab === 'search' ? 'picker.noResults' : 'picker.empty')} />
          ) : (
            rows.map((track) => (
              <TrackRow
                key={track.id}
                track={track}
                onPress={() => void pick(track)}
                // The menu can navigate away, so the picker closes first.
                onMore={() => {
                  close();
                  openMenu(track);
                }}
              />
            ))
          )}
        </ScrollView>
      </View>
    </Sheet>
  );
}
