import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Pressable, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { MusicNotes, PaperPlaneRight, Plus, Waveform } from 'phosphor-react-native';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { errorMessage, type Track } from '@/api';
import { useSession } from '@/auth';
import { OfflineBanner } from '@/components/Banners';
import { Button } from '@/components/Button';
import { Cover } from '@/components/Cover';
import { useConfirm } from '@/components/Dialogs';
import { EmptyState } from '@/components/EmptyState';
import { Equalizer } from '@/components/Equalizer';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { useSongPicker } from '@/components/SongPickerSheet';
import { T } from '@/components/Text';
import { toast } from '@/components/Toast';
import { TopBar } from '@/components/TopBar';
import { useJamActions } from '@/jam/actions';
import { useLocale } from '@/i18n';
import {
  seenMessageId,
  threadRows,
  trackIdFromGeetLink,
  type ThreadRow,
  dayLabel,
} from '@/lib/chat';
import { personName } from '@/lib/people';
import { usePlayerActions } from '@/player/actions';
import {
  mergeMessage,
  shouldSendTyping,
  TYPING_SHOW_MS,
  type MessageRow,
  useChannel,
} from '@/realtime';
import {
  MAX_MESSAGE_CHARS,
  MESSAGE_COUNTER_THRESHOLD,
  type ChatMessageItem,
} from '@/shared/social';
import { qk, useConversations, useSocialApi } from '@/social/hooks';
import { colors, radii } from '@/theme';

const SEEN_POLL_MS = 20_000;

const clock = (iso: string, lang: string) =>
  new Intl.DateTimeFormat(`${lang}-u-nu-latn`, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));

export function ChatThreadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const conversationId = String(id);
  const { t, language } = useLocale();
  const router = useRouter();
  const { me, api } = useSession();
  const social = useSocialApi();
  const jams = useJamActions();
  const queryClient = useQueryClient();
  const { playTrack } = usePlayerActions();
  const confirm = useConfirm((s) => s.ask);
  const pick = useSongPicker((s) => s.show);
  const conversations = useConversations();
  const other = conversations.data?.items.find((c) => c.id === conversationId)?.participant ?? null;
  const otherName = personName(other, t('user.someone'));

  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [otherReadAt, setOtherReadAt] = useState<string | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const channelRef = useRef<RealtimeChannel | null>(null);
  // Realtime handlers are created once per channel; read the id through a ref so a late-loading profile is seen.
  const meId = useRef(me?.id);
  meId.current = me?.id;
  const lastTypingSent = useRef(0);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const markRead = useCallback(() => {
    void social
      .markRead(conversationId)
      .then(() => queryClient.invalidateQueries({ queryKey: qk.conversations }))
      .catch(() => undefined);
  }, [social, conversationId, queryClient]);

  /** The API returns newest first; the screen keeps oldest first and inverts the list. */
  const loadFirst = useCallback(
    async (quiet = false) => {
      try {
        const page = await social.messages(conversationId);
        const fresh = [...page.items].reverse();
        setMessages((cur) => {
          if (!quiet) return fresh;
          const ids = new Set(fresh.map((m) => m.id));
          const older = cur.filter(
            (m) => !ids.has(m.id) && m.createdAt < (fresh[0]?.createdAt ?? ''),
          );
          return [...older, ...fresh];
        });
        if (!quiet) setCursor(page.nextCursor);
        setOtherReadAt(page.otherReadAt);
        setState('ready');
        if (!quiet) markRead();
      } catch (err) {
        if (!quiet) {
          setError(errorMessage(err));
          setState('error');
        }
      }
    },
    [social, conversationId, markRead],
  );
  useEffect(() => {
    setState('loading');
    void loadFirst();
  }, [loadFirst]);

  const loadOlder = async () => {
    if (!cursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await social.messages(conversationId, cursor);
      setMessages((cur) => [...[...page.items].reverse(), ...cur]);
      setCursor(page.nextCursor);
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setLoadingOlder(false);
    }
  };

  // ---- Realtime: new messages, soft deletes (rows are snake_case) and typing broadcasts ------
  const connection = useChannel({
    name: `chat:${conversationId}`,
    onChannel: (ch) => {
      channelRef.current = ch;
    },
    setup: (channel) => {
      channel
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'messages',
            filter: `conversation_id=eq.${conversationId}`,
          },
          (payload) => {
            const row = (payload.eventType === 'DELETE' ? payload.old : payload.new) as MessageRow;
            if (!row?.id) return;
            let refetch = false;
            setMessages((cur) => {
              const res = mergeMessage(cur, payload.eventType, row);
              refetch = res.needsRefetch;
              return res.list;
            });
            if (payload.eventType === 'INSERT' && row.sender_id !== meId.current) markRead();
            if (refetch) void loadFirst(true);
          },
        )
        .on('broadcast', { event: 'typing' }, (msg) => {
          if (msg.payload?.senderId === meId.current) return;
          setTyping(true);
          if (typingTimer.current) clearTimeout(typingTimer.current);
          typingTimer.current = setTimeout(() => setTyping(false), TYPING_SHOW_MS);
        });
    },
    onResync: () => void loadFirst(true),
  });
  useEffect(
    () => () => {
      if (typingTimer.current) clearTimeout(typingTimer.current);
    },
    [],
  );

  // `conversation_reads` is not in the Realtime publication, so "Seen" is refreshed by a light poll.
  useEffect(() => {
    const timer = setInterval(() => void loadFirst(true), SEEN_POLL_MS);
    return () => clearInterval(timer);
  }, [loadFirst]);

  const onChangeText = (v: string) => {
    setText(v.slice(0, MAX_MESSAGE_CHARS));
    const now = Date.now();
    if (v.length > 0 && shouldSendTyping(lastTypingSent.current, now) && connection === 'live') {
      lastTypingSent.current = now;
      void channelRef.current?.send({
        type: 'broadcast',
        event: 'typing',
        payload: { senderId: me?.id },
      });
    }
  };

  const append = (m: ChatMessageItem) =>
    setMessages((cur) => (cur.some((x) => x.id === m.id) ? cur : [...cur, m]));

  const sendText = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      append(await social.sendText(conversationId, body));
      setText('');
    } catch (err) {
      toast(errorMessage(err)); // the text stays in the field so nothing is lost
    } finally {
      setSending(false);
    }
  };

  const sendSong = (track: Track) =>
    social
      .sendTrack(conversationId, track.id)
      .then(append)
      .then(() => toast(t('chat.songSent')))
      .catch((err) => toast(errorMessage(err)));

  const sendJam = async () => {
    try {
      const snap = await jams.create();
      append(await social.sendJam(conversationId, snap.id));
      router.push(`/jam/${snap.id}`);
    } catch (err) {
      toast(errorMessage(err));
    }
  };

  const remove = (m: ChatMessageItem) =>
    confirm({
      title: t('chat.deleteConfirm'),
      confirmLabel: t('chat.delete'),
      run: () =>
        void social
          .deleteMessage(m.id)
          .then(() =>
            setMessages((cur) =>
              cur.map((x) =>
                x.id === m.id
                  ? { ...x, deletedAt: new Date().toISOString(), body: 'Message deleted' }
                  : x,
              ),
            ),
          )
          .catch((err) => toast(errorMessage(err))),
    });

  const playCard = async (trackId: string) => {
    try {
      const { track } = await api<{ track: Track }>(`/api/tracks/${trackId}`);
      await playTrack(track, [track], 'Chat');
    } catch (err) {
      toast(errorMessage(err));
    }
  };

  const rows = useMemo(() => threadRows(messages), [messages]);
  const seenId = useMemo(
    () => seenMessageId(messages, me?.id, otherReadAt),
    [messages, me?.id, otherReadAt],
  );
  const data = useMemo(() => [...rows].reverse(), [rows]);

  const label = (d: ReturnType<typeof dayLabel>) =>
    d.kind === 'today'
      ? t('time.today')
      : d.kind === 'yesterday'
        ? t('time.yesterday')
        : new Intl.DateTimeFormat(`${language}-u-nu-latn`, {
            day: 'numeric',
            month: 'short',
          }).format(d.date);

  const renderRow = ({ item: row }: { item: ThreadRow }) => {
    const m = row.message;
    const mine = m.senderId === me?.id;
    const deleted = !!m.deletedAt;
    const linkedTrackId = m.kind === 'text' && !deleted ? trackIdFromGeetLink(m.body ?? '') : null;
    return (
      <View>
        {row.dayStart ? (
          <T
            variant="caption"
            color={colors.text3}
            style={{ textAlign: 'center', paddingVertical: 12 }}
          >
            {label(dayLabel(row.dayStart))}
          </T>
        ) : null}
        <View
          style={{
            paddingHorizontal: 16,
            paddingTop: row.startsGroup ? 10 : 2,
            alignItems: mine ? 'flex-end' : 'flex-start',
          }}
        >
          <Pressable
            onLongPress={mine && !deleted ? () => remove(m) : undefined}
            accessibilityHint={mine && !deleted ? t('chat.deleteHint') : undefined}
            style={{
              maxWidth: '82%',
              backgroundColor: mine ? colors.accent : colors.raised,
              borderRadius: radii.sheet,
              borderBottomRightRadius: mine && row.endsGroup ? 6 : radii.sheet,
              borderBottomLeftRadius: !mine && row.endsGroup ? 6 : radii.sheet,
              paddingHorizontal: 14,
              paddingVertical: 9,
              opacity: deleted ? 0.6 : 1,
            }}
          >
            {deleted ? (
              <T
                variant="body"
                color={mine ? colors.onAccent : colors.text2}
                style={{ fontStyle: 'italic' }}
              >
                {t('chat.deleted')}
              </T>
            ) : m.kind === 'track' ? (
              m.track ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('a11y.playTrack', {
                    title: m.track.title,
                    artist: m.track.artist,
                  })}
                  onPress={() => void playCard(m.track!.id)}
                  disabled={m.track.status !== undefined && m.track.status !== 'ready'}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 200 }}
                >
                  <Cover uri={m.track.coverUrl} title={m.track.title} size={48} />
                  <View style={{ flex: 1 }}>
                    <T
                      variant="rowTitle"
                      color={mine ? colors.onAccent : colors.text}
                      numberOfLines={1}
                    >
                      {m.track.title}
                    </T>
                    <T
                      variant="meta"
                      color={mine ? colors.onAccent : colors.text2}
                      numberOfLines={1}
                    >
                      {m.track.artist}
                    </T>
                  </View>
                  <Icon as={MusicNotes} size={20} color={mine ? colors.onAccent : colors.accent} />
                </Pressable>
              ) : (
                <T variant="body" color={mine ? colors.onAccent : colors.text2}>
                  {t('chat.songGone')}
                </T>
              )
            ) : m.kind === 'jam' ? (
              <View style={{ gap: 6, minWidth: 200 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Icon as={Waveform} size={20} color={mine ? colors.onAccent : colors.accent} />
                  <T variant="rowTitle" color={mine ? colors.onAccent : colors.text}>
                    {t('chat.jamInvite')}
                  </T>
                </View>
                {m.jam && !m.jam.isEnded ? (
                  <Button
                    small
                    kind={mine ? 'secondary' : 'primary'}
                    label={t('chat.joinJam', { n: m.jam.memberCount })}
                    onPress={() => router.push(`/jam/join/${m.jam!.code}`)}
                  />
                ) : (
                  <T variant="meta" color={mine ? colors.onAccent : colors.text2}>
                    {t('chat.jamEnded')}
                  </T>
                )}
              </View>
            ) : (
              <View style={{ gap: 8 }}>
                <T variant="body" color={mine ? colors.onAccent : colors.text} selectable>
                  {m.body}
                </T>
                {linkedTrackId ? (
                  <Button
                    small
                    kind="secondary"
                    label={t('chat.playSong')}
                    onPress={() => void playCard(linkedTrackId)}
                  />
                ) : null}
              </View>
            )}
          </Pressable>
          {row.endsGroup ? (
            <T variant="caption" color={colors.text3} style={{ paddingTop: 2 }}>
              {clock(m.createdAt, language)}
              {seenId === m.id ? ` · ${t('chat.seen')}` : ''}
            </T>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopBar back title={otherName} />
      <OfflineBanner />
      {/* Android draws edge to edge, so the window does not resize for the keyboard. */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        {state === 'loading' ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Equalizer size={48} />
          </View>
        ) : state === 'error' ? (
          <EmptyState
            image="error"
            title={t('error.title')}
            sentence={error ?? undefined}
            action={<Button label={t('action.retry')} onPress={() => void loadFirst()} />}
          />
        ) : (
          <FlatList
            inverted
            data={data}
            keyExtractor={(r) => r.message.id}
            renderItem={renderRow}
            onEndReached={() => void loadOlder()}
            onEndReachedThreshold={0.4}
            keyboardShouldPersistTaps="handled"
            ListHeaderComponent={
              typing ? (
                <View
                  accessibilityLabel={t('chat.typing', { name: otherName })}
                  style={{ paddingHorizontal: 16, paddingVertical: 8, alignItems: 'flex-start' }}
                >
                  <View
                    style={{
                      backgroundColor: colors.raised,
                      borderRadius: radii.sheet,
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                    }}
                  >
                    <Equalizer size={14} />
                  </View>
                </View>
              ) : undefined
            }
            ListEmptyComponent={
              <View style={{ transform: [{ scaleY: -1 }] }}>
                <EmptyState
                  title={t('chat.threadEmpty', { name: otherName })}
                  sentence={t('chat.threadEmptyBody')}
                />
              </View>
            }
          />
        )}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: 4,
            paddingHorizontal: 8,
            paddingVertical: 8,
            borderTopWidth: 1,
            borderTopColor: colors.line,
            backgroundColor: colors.bg,
          }}
        >
          <IconButton
            icon={Plus}
            label={t('chat.attach')}
            onPress={() =>
              pick({
                title: t('chat.sendSong'),
                onPick: sendSong,
              })
            }
          />
          <View style={{ flex: 1 }}>
            <TextInput
              value={text}
              onChangeText={onChangeText}
              placeholder={t('chat.placeholder')}
              placeholderTextColor={colors.text3}
              accessibilityLabel={t('chat.placeholder')}
              multiline
              style={{
                maxHeight: 120,
                minHeight: 44,
                borderRadius: 22,
                backgroundColor: colors.raised,
                color: colors.text,
                paddingHorizontal: 16,
                paddingTop: 12,
                paddingBottom: 12,
                fontFamily: 'Inter-400',
                fontSize: 16,
              }}
            />
            {text.length >= MESSAGE_COUNTER_THRESHOLD ? (
              <T
                variant="caption"
                color={colors.text3}
                style={{ textAlign: 'right', paddingRight: 8 }}
              >
                {text.length}/{MAX_MESSAGE_CHARS}
              </T>
            ) : null}
          </View>
          {text.trim() ? (
            <IconButton
              icon={PaperPlaneRight}
              label={t('chat.send')}
              onPress={() => void sendText()}
              disabled={sending}
              color={colors.accent}
            />
          ) : (
            <IconButton icon={Waveform} label={t('chat.startJam')} onPress={() => void sendJam()} />
          )}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
