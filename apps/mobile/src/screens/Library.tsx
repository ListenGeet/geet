import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { ArrowCircleDown, CaretDown, Heart, Plus, UploadSimple } from 'phosphor-react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { errorMessage, libraryApi, type Track } from '@/api';
import { useSession } from '@/auth';
import { OfflineBanner } from '@/components/Banners';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { useConfirm, useNamePrompt } from '@/components/Dialogs';
import { Cover } from '@/components/Cover';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { PlaylistCover } from '@/components/PlaylistCover';
import { Sheet } from '@/components/Sheet';
import { LoadingRows } from '@/components/Skeleton';
import { T } from '@/components/Text';
import { toast } from '@/components/Toast';
import { TopBar } from '@/components/TopBar';
import { TrackRows } from '@/components/TrackRows';
import { useLocale } from '@/i18n';
import { groupByDay } from '@/lib/history';
import { playlistTracks } from '@/lib/playlist';
import { useOnline } from '@/lib/useOnline';
import { download, freeSpaceBytes, removeAllDownloads } from '@/offline/downloader';
import {
  filledBars,
  formatBytes,
  METER_REFERENCE_BYTES,
  sortByKey,
  toTrack,
  type SortKey,
} from '@/offline/model';
import { useOfflineStore } from '@/offline/store';
import { useFavourites } from '@/player/favourites';
import * as engine from '@/player/engine';
import { colors, layout, radii } from '@/theme';

type Tab = 'playlists' | 'favourites' | 'downloads' | 'history';
const TABS: Tab[] = ['playlists', 'favourites', 'downloads', 'history'];

function ListRow({
  cover,
  title,
  subtitle,
  onPress,
  icon,
}: {
  cover?: React.ReactNode;
  title: string;
  subtitle?: string;
  onPress: () => void;
  icon?: React.ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      onPress={onPress}
      style={({ pressed }) => ({
        height: 64,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: layout.gutter,
        backgroundColor: pressed ? colors.raised : 'transparent',
      })}
    >
      {cover ?? (
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: radii.cover,
            backgroundColor: colors.raised,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {icon}
        </View>
      )}
      <View style={{ flex: 1 }}>
        <T variant="rowTitle" numberOfLines={1}>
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

function PlayShuffle({ tracks, source }: { tracks: Track[]; source: string }) {
  const { t } = useLocale();
  if (!tracks.length) return null;
  return (
    <View
      style={{ flexDirection: 'row', gap: 8, paddingHorizontal: layout.gutter, paddingVertical: 8 }}
    >
      <Button
        label={t('lib.playAll')}
        onPress={() => void engine.playTrack(tracks[0]!, tracks, source)}
        style={{ flex: 1 }}
      />
      <Button
        label={t('lib.shuffleAll')}
        kind="secondary"
        style={{ flex: 1 }}
        onPress={() => {
          engine.setShuffle(true);
          const pick = tracks[Math.floor(Math.random() * tracks.length)]!;
          void engine.playTrack(pick, tracks, source);
        }}
      />
    </View>
  );
}

/** Library (doc 05): Playlists, Favourites, Downloads, History. Offline: only Downloads is usable. */
export function Library() {
  const { api } = useSession();
  const { t, language } = useLocale();
  const router = useRouter();
  const online = useOnline();
  const queryClient = useQueryClient();
  const lib = libraryApi(api);
  const [tab, setTab] = useState<Tab>('playlists');
  const [sort, setSort] = useState<SortKey>('recent');
  const [plusOpen, setPlusOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const askConfirm = useConfirm((s) => s.ask);
  const askName = useNamePrompt((s) => s.ask);
  const items = useOfflineStore((s) => s.items);
  const pending = useOfflineStore((s) => s.pending);
  const progress = useOfflineStore((s) => s.progress);
  const failed = useOfflineStore((s) => s.failed);
  const bytes = useOfflineStore((s) => s.bytes);
  const [free, setFree] = useState<number | null>(null);

  useEffect(() => {
    if (!online) setTab('downloads');
  }, [online]);
  useEffect(() => {
    if (tab === 'downloads') void freeSpaceBytes().then(setFree);
  }, [tab, bytes]);

  const playlists = useQuery({
    queryKey: ['playlists'],
    queryFn: () => lib.playlists(),
    enabled: online,
  });
  const favourites = useQuery({
    queryKey: ['favourites'],
    queryFn: () => lib.favourites(),
    enabled: online,
  });
  const history = useQuery({
    queryKey: ['history'],
    queryFn: () => lib.history(100),
    enabled: online && tab === 'history',
  });

  const favTracks = useMemo(
    () => (favourites.data?.items ?? []).map((i) => i.tracks).filter((x): x is Track => !!x),
    [favourites.data],
  );
  useEffect(() => {
    if (!favourites.data) return;
    const ids: Record<string, boolean> = {};
    favourites.data.items.forEach((i) => (ids[i.track_id] = true));
    useFavourites.setState({ ids });
  }, [favourites.data]);

  const mixes = (playlists.data?.items ?? [])
    .filter((p) => p.kind === 'mix')
    .sort((a, b) => (a.mix_index ?? 0) - (b.mix_index ?? 0));
  const userLists = sortByKey(
    (playlists.data?.items ?? []).filter((p) => p.kind === 'user'),
    sort,
    (p) => p.name,
  );
  const savedSorted = sortByKey(items, sort, (i) => i.title);
  const historyTracks = useMemo(() => {
    const rows = history.data?.items ?? [];
    // Dedupe consecutive plays of the same song (doc 05).
    return rows.filter((r, i) => r.tracks && (i === 0 || rows[i - 1]!.track_id !== r.track_id));
  }, [history.data]);

  const create = () =>
    askName({
      title: t('lib.create'),
      submitLabel: t('lib.create'),
      run: async (name) => {
        try {
          await lib.createPlaylist(name);
          toast(t('lib.playlistCreated'));
          setTab('playlists');
          void queryClient.invalidateQueries({ queryKey: ['playlists'] });
        } catch (err) {
          toast(errorMessage(err));
        }
      },
    });

  const refetchAll = () =>
    void Promise.all([
      playlists.refetch(),
      favourites.refetch(),
      tab === 'history' ? history.refetch() : null,
    ]);
  const counts: Record<Tab, number | null> = {
    playlists: playlists.data ? userLists.length : null,
    favourites: favourites.data ? favTracks.length : null,
    downloads: items.length,
    history: null,
  };
  const tabLabel: Record<Tab, string> = {
    playlists: t('lib.playlists'),
    favourites: t('lib.favourites'),
    downloads: t('lib.downloads'),
    history: t('lib.history'),
  };

  const body = () => {
    if (!online && tab !== 'downloads') {
      return (
        <EmptyState
          image="offline"
          title={t('lib.needsConnection')}
          sentence={t('lib.needsConnectionHelp')}
          action={<Button label={t('lib.openDownloads')} onPress={() => setTab('downloads')} />}
        />
      );
    }
    if (tab === 'playlists') {
      if (playlists.isLoading) return <LoadingRows />;
      if (playlists.isError)
        return (
          <EmptyState
            image="error"
            title={t('err.generic')}
            sentence={t('err.help')}
            action={
              <Button
                kind="secondary"
                label={t('action.retry')}
                onPress={() => void playlists.refetch()}
              />
            }
          />
        );
      return (
        <View>
          <ListRow
            title={t('lib.favourites')}
            subtitle={t('lib.songsCount', { n: favTracks.length })}
            icon={<Icon as={Heart} active color={colors.accent} />}
            onPress={() => setTab('favourites')}
          />
          <ListRow
            title={t('lib.downloads')}
            subtitle={t('lib.songsCount', { n: items.length })}
            icon={<Icon as={ArrowCircleDown} active color={colors.accent} />}
            onPress={() => setTab('downloads')}
          />
          {mixes.map((m) => (
            <ListRow
              key={m.id}
              title={t('lib.dailyMix', { n: m.mix_index ?? 1 })}
              subtitle={t('lib.songsCount', { n: m.playlist_tracks.length })}
              cover={<PlaylistCover tracks={playlistTracks(m)} size={48} title={m.name} />}
              onPress={() => router.push({ pathname: '/playlist/[id]', params: { id: m.id } })}
            />
          ))}
          {userLists.map((p) => (
            <ListRow
              key={p.id}
              title={p.name}
              subtitle={t('lib.songsCount', { n: p.playlist_tracks.length })}
              cover={<PlaylistCover tracks={playlistTracks(p)} size={48} title={p.name} />}
              onPress={() => router.push({ pathname: '/playlist/[id]', params: { id: p.id } })}
            />
          ))}
          <ListRow
            title={t('lib.create')}
            icon={<Icon as={Plus} color={colors.accent} />}
            onPress={create}
          />
        </View>
      );
    }
    if (tab === 'favourites') {
      if (favourites.isLoading) return <LoadingRows />;
      if (!favTracks.length)
        return (
          <EmptyState
            title={t('lib.favEmpty')}
            action={<Button label={t('lib.findSongs')} onPress={() => router.push('/search')} />}
          />
        );
      return (
        <View>
          <PlayShuffle tracks={favTracks} source="Favourites" />
          <TrackRows tracks={favTracks} source="Favourites" />
        </View>
      );
    }
    if (tab === 'history') {
      if (history.isLoading) return <LoadingRows />;
      if (!historyTracks.length)
        return (
          <EmptyState
            title={t('lib.historyEmpty')}
            action={<Button label={t('lib.findSongs')} onPress={() => router.push('/search')} />}
          />
        );
      const groups = groupByDay(
        historyTracks,
        new Date(),
        language === 'en' ? 'en-GB' : language === 'pa' ? 'pa-IN' : 'hi-IN',
        { today: t('lib.today'), yesterday: t('lib.yesterday') },
      );
      return (
        <View>
          <View style={{ alignItems: 'flex-start', paddingHorizontal: layout.gutter }}>
            <Button
              kind="text"
              small
              label={t('lib.clearHistory')}
              onPress={() =>
                askConfirm({
                  title: t('lib.clearHistoryConfirm'),
                  confirmLabel: t('lib.clearHistory'),
                  run: async () => {
                    try {
                      await lib.clearHistory();
                      queryClient.setQueryData(['history'], { items: [] });
                      toast(t('lib.historyCleared'));
                    } catch (e) {
                      toast(errorMessage(e));
                    }
                  },
                })
              }
            />
          </View>
          {groups.map((g) => (
            <View key={g.label}>
              <T
                variant="caption"
                color={colors.text2}
                style={{ paddingHorizontal: layout.gutter, marginTop: 12 }}
              >
                {g.label}
              </T>
              <TrackRows tracks={g.items.map((r) => r.tracks!)} source="History" />
            </View>
          ))}
        </View>
      );
    }
    // downloads
    const pendingIds = Object.keys(pending).filter((id) => !items.some((i) => i.id === id));
    const cap =
      free !== null ? Math.max(free + bytes, METER_REFERENCE_BYTES) : METER_REFERENCE_BYTES;
    const filled = filledBars(bytes, cap);
    if (!items.length && !pendingIds.length) {
      return (
        <EmptyState
          image="no-downloads"
          title={t('lib.dlEmptyTitle')}
          sentence={t('lib.dlEmptyHelp')}
          action={<Button label={t('lib.findSongs')} onPress={() => router.push('/search')} />}
        />
      );
    }
    const saved = savedSorted.map(toTrack);
    return (
      <View>
        <View style={{ paddingHorizontal: layout.gutter, paddingVertical: 12, gap: 8 }}>
          <View
            style={{ flexDirection: 'row', gap: 3 }}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 20, now: filled }}
            accessibilityLabel={t('lib.dlUsage', { size: formatBytes(bytes) })}
          >
            {Array.from({ length: 20 }, (_, i) => (
              <View
                key={i}
                style={{
                  flex: 1,
                  height: 14,
                  borderRadius: radii.pill,
                  backgroundColor: i < filled ? colors.accent : colors.lineStrong,
                }}
              />
            ))}
          </View>
          <View
            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <T variant="meta" color={colors.text2}>
              {t('lib.dlUsage', { size: formatBytes(bytes) })}
            </T>
            {items.length ? (
              <Button
                kind="text"
                small
                label={t('lib.removeAll')}
                onPress={() =>
                  askConfirm({
                    title: t('lib.removeAllConfirm'),
                    confirmLabel: t('lib.removeAll'),
                    run: () => void removeAllDownloads(),
                  })
                }
              />
            ) : null}
          </View>
        </View>
        {pendingIds.map((id) => {
          const track = pending[id]!;
          const isFailed = !!failed[id];
          return (
            <View
              key={id}
              style={{
                height: 56,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                paddingHorizontal: layout.gutter,
              }}
            >
              <Cover uri={track.coverUrl} title={track.title} size={48} />
              <View style={{ flex: 1 }}>
                <T
                  variant="rowTitle"
                  numberOfLines={1}
                  color={isFailed ? colors.danger : colors.text}
                >
                  {track.title}
                </T>
                <T variant="meta" color={isFailed ? colors.danger : colors.text2}>
                  {isFailed ? t('lib.failed') : t('dl.saving', { pct: progress[id] ?? 0 })}
                </T>
              </View>
              {isFailed ? (
                <Button
                  small
                  kind="secondary"
                  label={t('lib.retry')}
                  onPress={() => void download(track, api, { toast, noSpace: t('dl.noSpace') })}
                />
              ) : null}
            </View>
          );
        })}
        <PlayShuffle tracks={saved} source="Downloads" />
        <TrackRows tracks={saved} source="Downloads" />
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopBar
        title={t('lib.title')}
        right={<IconButton icon={Plus} label={t('lib.create')} onPress={() => setPlusOpen(true)} />}
      />
      <OfflineBanner />
      <View style={{ paddingBottom: 4 }}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={TABS}
          keyExtractor={(x) => x}
          contentContainerStyle={{ paddingHorizontal: layout.gutter, gap: 8, paddingVertical: 8 }}
          renderItem={({ item }) => (
            <Chip
              label={`${tabLabel[item]}${counts[item] ? ` · ${counts[item]}` : ''}`}
              selected={tab === item}
              onPress={() => setTab(item)}
            />
          )}
        />
        {tab === 'playlists' || tab === 'downloads' ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setSortOpen(true)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: layout.gutter,
              minHeight: 36,
            }}
          >
            <T variant="meta" color={colors.text2}>
              {sort === 'recent' ? t('lib.sortRecent') : t('lib.sortName')}
            </T>
            <Icon as={CaretDown} size={14} color={colors.text2} />
          </Pressable>
        ) : null}
      </View>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={playlists.isRefetching || favourites.isRefetching}
            onRefresh={refetchAll}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.surface}
          />
        }
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        {body()}
      </ScrollView>

      <Sheet open={plusOpen} onClose={() => setPlusOpen(false)} label={t('lib.create')}>
        <ListRow
          title={t('lib.create')}
          icon={<Icon as={Plus} />}
          onPress={() => {
            setPlusOpen(false);
            create();
          }}
        />
        <ListRow
          title={t('lib.upload')}
          icon={<Icon as={UploadSimple} />}
          onPress={() => {
            setPlusOpen(false);
            router.push('/upload');
          }}
        />
      </Sheet>
      <Sheet open={sortOpen} onClose={() => setSortOpen(false)} label={t('lib.sortRecent')}>
        {(['recent', 'name'] as const).map((k) => (
          <Pressable
            key={k}
            accessibilityRole="radio"
            accessibilityState={{ selected: sort === k }}
            onPress={() => {
              setSort(k);
              setSortOpen(false);
            }}
            style={{ height: 48, justifyContent: 'center', paddingHorizontal: 24 }}
          >
            <T variant="rowTitle" color={sort === k ? colors.accent : colors.text}>
              {k === 'recent' ? t('lib.sortRecent') : t('lib.sortName')}
            </T>
          </Pressable>
        ))}
      </Sheet>
    </View>
  );
}
