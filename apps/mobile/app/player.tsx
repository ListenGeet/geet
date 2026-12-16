import { useEffect, useRef, useState } from 'react';
import {
  Image,
  PanResponder,
  Pressable,
  ScrollView,
  Share,
  View,
  useWindowDimensions,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  CaretDown,
  DotsThree,
  Moon,
  Playlist,
  Repeat,
  RepeatOnce,
  ShareNetwork,
  Shuffle,
  SkipBack,
  SkipForward,
  TextAa,
  User,
  LinkSimple,
  Timer,
} from 'phosphor-react-native';
import { canShowLyrics } from '@geet/shared';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '@/auth';
import { Cover } from '@/components/Cover';
import { DownloadButton } from '@/components/DownloadButton';
import { HeartButton } from '@/components/HeartButton';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { LyricsView } from '@/components/LyricsView';
import { PlayButton } from '@/components/PlayButton';
import { QueueSheet } from '@/components/QueueSheet';
import { Sheet } from '@/components/Sheet';
import { SleepSheet } from '@/components/SleepSheet';
import { T } from '@/components/Text';
import { toast } from '@/components/Toast';
import { WaveformScrubber } from '@/components/WaveformScrubber';
import { useLocale } from '@/i18n';
import { shareUrl } from '@/lib/links';
import * as engine from '@/player/engine';
import { cachedLyrics } from '@/offline/downloader';
import { localItem } from '@/offline/store';
import { assetUrl, isNetworkError, type ArtistPageData, type MeDto } from '@/api';
import type { Lyrics } from '@/player/lyrics';
import { formatRemaining } from '@/player/sleepTimer';
import { usePlayerStore } from '@/player/store';
import { colors, layout } from '@/theme';

/**
 * Full player (doc 06), a modal sheet over the tabs: top row, cover (swipe = next/previous),
 * title and heart, waveform scrubber, transport, action row (Lyrics, Queue, Share). Download, Jam
 * and the other menu items arrive with their phases. Android back and the chevron both close it.
 */
export default function FullPlayer() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { t } = useLocale();
  const { api, me, setMe } = useSession();
  const s = usePlayerStore();
  const track = s.queue.current;
  const [lyricsOpen, setLyricsOpen] = useState(false);
  const [queueOpen, setQueueOpen] = useState(false);
  const [sleepOpen, setSleepOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const keepAwake = me?.keepScreenAwake !== false;
  useEffect(() => {
    if (!keepAwake) return;
    void activateKeepAwakeAsync('geet-player');
    return () => void deactivateKeepAwake('geet-player');
  }, [keepAwake]);

  useEffect(() => {
    if (!track) router.back();
  }, [track, router]);
  useEffect(() => setLyricsOpen(false), [track?.id]);
  useEffect(() => {
    if (!s.sleep.endsAt) return;
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, [s.sleep.endsAt]);

  const lyricsQuery = useQuery({
    queryKey: ['lyrics', track?.id],
    queryFn: async () => {
      const id = track!.id;
      // Saved songs read lyrics from the device first; any song falls back to the cache when offline.
      const fromCache = async () => {
        const raw = await cachedLyrics(id);
        return raw ? (JSON.parse(raw) as { lyrics: Lyrics | null }) : null;
      };
      if (localItem(id)) {
        const cached = await fromCache();
        if (cached) return cached;
        if (track?.hasLyrics !== true) return { lyrics: null };
      }
      try {
        return await api<{ lyrics: Lyrics | null }>(`/api/lyrics/${id}`);
      } catch (err) {
        const cached = isNetworkError(err) ? await fromCache() : null;
        if (cached) return cached;
        throw err;
      }
    },
    enabled:
      !!track &&
      me?.showLyrics !== false &&
      (track.hasLyrics === true || (!!track && !!localItem(track.id))),
    staleTime: 3_600_000,
  });
  const lyrics = lyricsQuery.data?.lyrics ?? null;
  const hasLyrics = !!lyrics && (!!lyrics.plain || !!lyrics.synced?.length);
  const offlineLyricsAvailable = !!track && !!localItem(track.id) && hasLyrics;
  const lyricsAvailable = canShowLyrics({
    trackHasLyrics: track?.hasLyrics,
    showLyrics: me?.showLyrics,
    lyricsLoaded: lyricsQuery.isSuccess,
    fetchedLyricsAvailable: hasLyrics,
    offlineLyricsAvailable,
  });
  const artistRef = track?.artists?.[0];
  const artistQuery = useQuery({
    queryKey: ['artist-full-player', artistRef?.id],
    queryFn: () => api<ArtistPageData>(`/api/artists/${encodeURIComponent(artistRef!.id)}`),
    enabled: !!artistRef?.id,
    staleTime: 60_000,
  });
  const [creditsExpanded, setCreditsExpanded] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  useEffect(() => {
    if (lyricsQuery.isSuccess && !hasLyrics) setLyricsOpen(false);
  }, [hasLyrics, lyricsQuery.isSuccess]);

  const swipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderRelease: (_, g) => {
        if (g.dx < -60) void engine.next();
        else if (g.dx > 60) void engine.previous();
      },
    }),
  ).current;

  if (!track) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  const coverSize = Math.min(width - 48, 420, height * 0.38);
  const repeatLabel =
    s.queue.repeat === 'off'
      ? t('player.repeatOff')
      : s.queue.repeat === 'all'
        ? t('player.repeatAll')
        : t('player.repeatOne');
  const busy = s.buffering || s.loading;
  const sleepLeft = s.sleep.endsAt ? formatRemaining(s.sleep.endsAt - now) : null;
  const goArtist = () => {
    setMenuOpen(false);
    router.replace({
      pathname: '/artist/[id]',
      params: { id: track.artists?.[0]?.id ?? track.artist },
    });
  };
  const shareTrack = () =>
    void Share.share({ message: `${track.title} · ${track.artist}\n${shareUrl.track(track.id)}` });
  const artistName = artistQuery.data?.name ?? artistRef?.name;
  const following =
    !!artistName &&
    !!me?.favouriteArtists.some(
      (name) =>
        name.normalize('NFKC').trim().toLocaleLowerCase('en') ===
        artistName.normalize('NFKC').trim().toLocaleLowerCase('en'),
    );
  const toggleFollow = async () => {
    if (!me || !artistName || followBusy) return;
    setFollowBusy(true);
    try {
      const current = new Set(me.favouriteArtists);
      if (following) current.delete(artistName);
      else current.add(artistName);
      setMe(
        await api<MeDto>('/api/me', {
          method: 'PATCH',
          body: { favouriteArtists: [...current] },
        }),
      );
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not update artist.');
    } finally {
      setFollowBusy(false);
    }
  };
  const nextTrack =
    s.queue.userQueue[0]?.track ?? s.queue.context[s.queue.contextIndex + 1] ?? null;

  const menuRow = (icon: typeof User, label: string, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        height: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        paddingHorizontal: 24,
        backgroundColor: pressed ? colors.raised : 'transparent',
      })}
    >
      <Icon as={icon} />
      <T variant="rowTitle">{label}</T>
    </Pressable>
  );

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bg,
        paddingTop: insets.top,
        paddingBottom: insets.bottom + 8,
      }}
    >
      <View
        style={{
          height: layout.topBar,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 4,
        }}
      >
        <IconButton icon={CaretDown} label={t('player.close')} onPress={() => router.back()} />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <T variant="caption" color={colors.text2}>
            {t('player.playingFrom')}
          </T>
          <T variant="meta" numberOfLines={1}>
            {s.source}
          </T>
        </View>
        <IconButton icon={DotsThree} label={t('player.menu')} onPress={() => setMenuOpen(true)} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        scrollEnabled={!lyricsOpen}
        contentContainerStyle={{
          alignItems: 'center',
          gap: 20,
          paddingBottom: 24,
        }}
      >
        {lyricsOpen && lyrics ? (
          <View style={{ flex: 1, width: '100%' }}>
            <LyricsView lyrics={lyrics} />
          </View>
        ) : (
          <View
            style={{
              width: '100%',
              minHeight: Math.min(coverSize + 12, height * 0.42),
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.surface,
            }}
          >
            {assetUrl(track.coverUrl) ? (
              <Image
                source={{ uri: assetUrl(track.coverUrl) ?? undefined }}
                accessibilityLabel=""
                blurRadius={18}
                style={{
                  position: 'absolute',
                  width: '100%',
                  height: '100%',
                  opacity: 0.35,
                }}
              />
            ) : null}
            <View {...swipe.panHandlers} style={{ width: coverSize, height: coverSize }}>
              <Cover uri={track.coverUrl} title={track.title} size={coverSize} />
            </View>
          </View>
        )}

        {!lyricsOpen ? (
          <View style={{ alignSelf: 'stretch', paddingHorizontal: 24, gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <T variant="h1" numberOfLines={1} style={{ fontSize: 24, lineHeight: 30 }}>
                  {track.title}
                </T>
                <Pressable accessibilityRole="link" onPress={goArtist} hitSlop={8}>
                  <T variant="body" color={colors.text2} numberOfLines={1} style={{ fontSize: 16 }}>
                    {track.artist}
                  </T>
                </Pressable>
              </View>
              <HeartButton track={track} size={28} />
            </View>

            <WaveformScrubber
              trackId={track.id}
              waveform={track.waveform}
              positionMs={s.positionMs}
              durationMs={s.durationMs}
              previewEnding={s.previewPhase === 'ending'}
              onSeek={(ms) => void engine.seek(ms)}
            />

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: 4,
              }}
            >
              <IconButton
                icon={Shuffle}
                active={s.queue.shuffle}
                color={s.queue.shuffle ? colors.accent : colors.text}
                label={t('player.shuffle')}
                onPress={() => engine.setShuffle(!s.queue.shuffle)}
              />
              <IconButton
                icon={SkipBack}
                active
                size={28}
                label={t('player.previous')}
                onPress={() => void engine.previous()}
              />
              <PlayButton
                size={72}
                playing={s.playing}
                busy={busy}
                label={s.playing ? t('action.pause') : t('action.play')}
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  void engine.toggle();
                }}
              />
              <IconButton
                icon={SkipForward}
                active
                size={28}
                label={t('player.next')}
                onPress={() => void engine.next()}
              />
              <IconButton
                icon={s.queue.repeat === 'one' ? RepeatOnce : Repeat}
                color={s.queue.repeat === 'off' ? colors.text : colors.accent}
                label={repeatLabel}
                onPress={() => void engine.cycleRepeat()}
              />
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-around',
                marginTop: 4,
              }}
            >
              {lyricsAvailable ? (
                <IconButton
                  icon={TextAa}
                  active={lyricsOpen}
                  color={lyricsOpen ? colors.accent : colors.text}
                  label={t('player.lyrics')}
                  onPress={() => setLyricsOpen((v) => !v)}
                />
              ) : null}
              <DownloadButton track={track} />
              <IconButton
                icon={Playlist}
                label={t('player.queue')}
                onPress={() => setQueueOpen(true)}
              />
              <IconButton icon={ShareNetwork} label={t('player.share')} onPress={shareTrack} />
            </View>
            {sleepLeft ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setSleepOpen(true)}
                style={{
                  flexDirection: 'row',
                  alignSelf: 'center',
                  alignItems: 'center',
                  gap: 6,
                  minHeight: 32,
                }}
              >
                <Icon as={Moon} size={16} color={colors.text2} active />
                <T variant="meta" color={colors.text2}>
                  {s.sleep.option === 'end'
                    ? t('player.sleepEnd')
                    : t('player.sleepLeft', { time: sleepLeft })}
                </T>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {!lyricsOpen && artistName ? (
          <View
            style={{
              alignSelf: 'stretch',
              marginHorizontal: 24,
              padding: 18,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: colors.line,
              backgroundColor: colors.surface,
              gap: 12,
            }}
          >
            <T variant="h2">About the artist</T>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`View ${artistName}'s artist page`}
                onPress={goArtist}
                style={{
                  width: 76,
                  height: 76,
                  borderRadius: 38,
                  overflow: 'hidden',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: colors.raised,
                }}
              >
                {assetUrl(artistQuery.data?.imageUrl) ? (
                  <Image
                    source={{ uri: assetUrl(artistQuery.data?.imageUrl) ?? undefined }}
                    accessibilityLabel=""
                    style={{ width: 76, height: 76 }}
                  />
                ) : (
                  <T variant="h1" color={colors.accent}>
                    {artistName.slice(0, 1).toLocaleUpperCase()}
                  </T>
                )}
              </Pressable>
              <View style={{ flex: 1, gap: 5 }}>
                <Pressable
                  accessibilityRole="link"
                  onPress={goArtist}
                  style={{ minHeight: 44, justifyContent: 'center' }}
                >
                  <T variant="rowTitle">{artistName}</T>
                </Pressable>
                {artistQuery.data ? (
                  <T variant="meta" color={colors.text2}>
                    {artistQuery.data.trackCount} songs on Geet
                  </T>
                ) : null}
                {me ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      following ? `Unfollow ${artistName}` : `Follow ${artistName}`
                    }
                    accessibilityState={{ disabled: followBusy, selected: following }}
                    disabled={followBusy}
                    onPress={() => void toggleFollow()}
                    style={{ minHeight: 44, justifyContent: 'center' }}
                  >
                    <T variant="meta" color={colors.accent}>
                      {following ? 'Following' : 'Follow'}
                    </T>
                  </Pressable>
                ) : null}
              </View>
            </View>
            {artistQuery.data?.imageCredit ? (
              <T variant="meta" color={colors.text2}>
                Image: {artistQuery.data.imageCredit.author} ·{' '}
                {artistQuery.data.imageCredit.license}
              </T>
            ) : null}
          </View>
        ) : null}

        {!lyricsOpen && track.credits?.length ? (
          <View
            style={{
              alignSelf: 'stretch',
              marginHorizontal: 24,
              padding: 18,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: colors.line,
              backgroundColor: colors.surface,
              gap: 12,
            }}
          >
            <T variant="h2">Credits</T>
            {(creditsExpanded ? track.credits : track.credits.slice(0, 4)).map((credit) => (
              <Pressable
                key={credit.artistId}
                accessibilityRole="link"
                accessibilityLabel={`${credit.name}, ${credit.roles.join(', ')}`}
                onPress={() =>
                  router.push({ pathname: '/artist/[id]', params: { id: credit.artistId } })
                }
                style={{ minHeight: 44, justifyContent: 'center', gap: 3 }}
              >
                <T variant="rowTitle">{credit.name}</T>
                <T variant="meta" color={colors.text2}>
                  {credit.roles
                    .map((role) =>
                      role
                        .split('_')
                        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
                        .join(' '),
                    )
                    .join(' · ')}
                </T>
              </Pressable>
            ))}
            {track.credits.length > 4 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: creditsExpanded }}
                onPress={() => setCreditsExpanded((value) => !value)}
                style={{ minHeight: 44, justifyContent: 'center' }}
              >
                <T variant="meta" color={colors.accent}>
                  {creditsExpanded ? 'Show less' : 'Show all'}
                </T>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {!lyricsOpen ? (
          <View
            style={{
              alignSelf: 'stretch',
              marginHorizontal: 24,
              padding: 18,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: colors.line,
              backgroundColor: colors.surface,
              gap: 12,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <T variant="h2">Next in queue</T>
              <Pressable
                accessibilityRole="button"
                onPress={() => setQueueOpen(true)}
                style={{ minHeight: 44, justifyContent: 'center' }}
              >
                <T variant="meta" color={colors.accent}>
                  Open queue
                </T>
              </Pressable>
            </View>
            {nextTrack ? (
              <Pressable
                accessibilityRole="link"
                onPress={() => void engine.next()}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
              >
                <Cover uri={nextTrack.coverUrl} title={nextTrack.title} size={48} />
                <View style={{ flex: 1 }}>
                  <T variant="rowTitle" numberOfLines={1}>
                    {nextTrack.title}
                  </T>
                  <T variant="meta" color={colors.text2} numberOfLines={1}>
                    {nextTrack.artist}
                  </T>
                </View>
              </Pressable>
            ) : (
              <T variant="meta" color={colors.text2}>
                No more songs in the queue.
              </T>
            )}
          </View>
        ) : null}
      </ScrollView>

      <QueueSheet open={queueOpen} onClose={() => setQueueOpen(false)} />
      <SleepSheet open={sleepOpen} onClose={() => setSleepOpen(false)} />
      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} label={t('player.menu')}>
        {menuRow(User, t('menu.goToArtist'), goArtist)}
        {menuRow(Timer, t('player.sleep'), () => {
          setMenuOpen(false);
          setSleepOpen(true);
        })}
        {menuRow(LinkSimple, t('player.copyLink'), () => {
          setMenuOpen(false);
          void Clipboard.setStringAsync(shareUrl.track(track.id)).then(() =>
            toast(t('toast.share')),
          );
        })}
      </Sheet>
    </View>
  );
}
