import { useEffect, useRef, useState } from 'react';
import { PanResponder, Pressable, Share, View, useWindowDimensions } from 'react-native';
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
import { isNetworkError } from '@/api';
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
  const { api, me } = useSession();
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
      }
      try {
        return await api<{ lyrics: Lyrics | null }>(`/api/lyrics/${id}`);
      } catch (err) {
        const cached = isNetworkError(err) ? await fromCache() : null;
        if (cached) return cached;
        throw err;
      }
    },
    enabled: !!track && me?.showLyrics !== false,
    staleTime: 3_600_000,
  });
  const lyrics = lyricsQuery.data?.lyrics ?? null;
  const hasLyrics = !!lyrics && (!!lyrics.plain || !!lyrics.synced?.length);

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
  const firstArtist = track.artist.split(',')[0]?.trim() ?? track.artist;
  const goArtist = () => {
    setMenuOpen(false);
    router.replace({
      pathname: '/artist/[key]',
      params: { key: firstArtist.normalize('NFKC').toLocaleLowerCase('en') },
    });
  };
  const shareTrack = () =>
    void Share.share({ message: `${track.title} · ${track.artist}\n${shareUrl.track(track.id)}` });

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

      {lyricsOpen && lyrics ? (
        <View style={{ flex: 1 }}>
          <LyricsView lyrics={lyrics} />
        </View>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <View {...swipe.panHandlers} style={{ width: coverSize, height: coverSize }}>
            <Cover uri={track.coverUrl} title={track.title} size={coverSize} />
          </View>
        </View>
      )}

      <View style={{ paddingHorizontal: 24, gap: 8 }}>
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
          {hasLyrics ? (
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
