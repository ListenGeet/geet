import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, TextInput, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowUp, NotePencil } from 'phosphor-react-native';
import {
  aiApi,
  AI_INPUT_MAX,
  classifyAiError,
  errorMessage,
  limitState,
  sanitizeHistory,
  type AiCard,
  type AiMessage,
  type AiProposal,
} from '@/api';
import { askGeet } from '@/api/aiStream';
import { useSession } from '@/auth';
import { OfflineBanner } from '@/components/Banners';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Equalizer } from '@/components/Equalizer';
import { GateScreen } from '@/components/GateScreen';
import { IconButton } from '@/components/IconButton';
import { T } from '@/components/Text';
import { toast } from '@/components/Toast';
import { TopBar } from '@/components/TopBar';
import { useTrackMenu } from '@/components/TrackMenu';
import { TrackRow } from '@/components/TrackRow';
import { useLocale } from '@/i18n';
import { kv } from '@/lib/kv';
import { usePlayerActions } from '@/player/actions';
import { usePlayerStore } from '@/player/store';
import { colors, layout, radii } from '@/theme';

const HISTORY_KEY = 'geet-ask-history';
const STARTER_KEYS = ['ask.starter1', 'ask.starter2', 'ask.starter3'] as const;

/**
 * Ask Geet (docs/08). Catalogue only: every song shown comes from the server's own cards, never
 * from model text. Playlist changes happen only after the person taps the proposal button
 * (POST /api/ai/confirm). History stays on this device (last 20 turns), per account.
 */
export function AssistantScreen() {
  const { status, me, api, getToken } = useSession();
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const { playTrack } = usePlayerActions();
  const currentId = usePlayerStore((s) => s.queue.current?.id ?? null);
  const playing = usePlayerStore((s) => s.playing);
  const openMenu = useTrackMenu((s) => s.open);
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const list = useRef<FlatList<AiMessage>>(null);
  const loaded = useRef(false);
  const key = me ? `${HISTORY_KEY}:${me.id}` : null;

  useEffect(() => {
    if (status !== 'ready' || !key) return;
    loaded.current = false;
    void kv.get(key).then((raw) => {
      try {
        setMessages(sanitizeHistory(raw ? JSON.parse(raw) : []));
      } catch {
        void kv.remove(key);
      }
      loaded.current = true;
    });
  }, [key, status]);
  useEffect(() => {
    if (key && loaded.current && !busy) void kv.set(key, JSON.stringify(messages.slice(-20)));
  }, [messages, key, busy]);
  useEffect(() => () => abort.current?.abort(), []);

  const limit = limitState(remaining);

  const send = useCallback(
    async (raw: string) => {
      const content = raw.trim().slice(0, AI_INPUT_MAX);
      if (!content || busy || limit === 'none') return;
      const history: AiMessage[] = [...messages, { role: 'user', content }];
      setMessages([...history, { role: 'assistant', content: '', cards: [] }]);
      setInput('');
      setError(null);
      setBusy(true);
      const controller = new AbortController();
      abort.current = controller;
      const patchLast = (fn: (m: AiMessage) => AiMessage) =>
        setMessages((cur) => (cur.length ? [...cur.slice(0, -1), fn(cur[cur.length - 1]!)] : cur));
      try {
        await askGeet(
          getToken,
          history,
          {
            onCards: (cards) => patchLast((m) => ({ ...m, cards })),
            onText: (chunk) => patchLast((m) => ({ ...m, content: m.content + chunk })),
            onDone: (d) => setRemaining(d.remaining),
          },
          controller.signal,
        );
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        const failure = classifyAiError(err);
        if (failure.kind === 'daily') setRemaining(0);
        setError(failure.message);
        // Drop the empty assistant bubble; keep what was streamed so far if any.
        setMessages((cur) => {
          const last = cur[cur.length - 1];
          return last && last.role === 'assistant' && !last.content && !(last.cards?.length ?? 0)
            ? cur.slice(0, -1)
            : cur;
        });
      } finally {
        if (abort.current === controller) setBusy(false);
      }
    },
    [busy, getToken, limit, messages],
  );

  const newChat = () => {
    abort.current?.abort();
    setMessages([]);
    setInput('');
    setError(null);
    setBusy(false);
    if (key) void kv.remove(key);
  };

  const confirm = async (proposal: AiProposal, id: string) => {
    setConfirming(id);
    try {
      const res = await aiApi(api).confirm({
        action: proposal.action,
        name: proposal.name,
        playlistId: proposal.playlistId,
        trackIds: proposal.tracks.map((x) => x.id),
      });
      void queryClient.invalidateQueries({ queryKey: ['playlists'] });
      toast(
        proposal.action === 'create'
          ? t('ask.created', { name: res.playlist.name })
          : t('ask.added', { name: res.playlist.name }),
      );
      setMessages((cur) =>
        [
          ...cur,
          {
            role: 'assistant' as const,
            content: t('ask.playlistDone', { name: res.playlist.name }),
            cards: [],
          },
        ].slice(-20),
      );
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setConfirming(null);
    }
  };

  const renderCards = (cards: AiCard[] | undefined, mi: number) =>
    (cards ?? []).map((card, ci) => {
      const id = `${mi}-${ci}`;
      const tracks = card.tracks ?? card.play ?? card.proposal?.tracks ?? [];
      return (
        <View
          key={id}
          style={{
            marginTop: 8,
            backgroundColor: colors.surface,
            borderRadius: radii.input,
            overflow: 'hidden',
          }}
        >
          {card.proposal ? (
            <View style={{ padding: 12, gap: 4 }}>
              <T variant="rowTitle">
                {card.proposal.action === 'create'
                  ? card.proposal.name
                  : t('ask.addTo', { name: card.proposal.playlistName ?? '' })}
              </T>
              <T variant="meta" color={colors.text2}>
                {t('ask.songCount', { n: card.proposal.tracks.length })}
              </T>
            </View>
          ) : null}
          {tracks.map((track) => (
            <TrackRow
              key={track.id}
              track={track}
              current={currentId === track.id}
              playing={playing}
              onPress={() => void playTrack(track, tracks, 'Ask Geet')}
              onMore={() => openMenu(track)}
            />
          ))}
          <View style={{ flexDirection: 'row', gap: 8, padding: 12 }}>
            {tracks.length > 0 && !card.proposal ? (
              <Button
                small
                label={t('ask.playAll')}
                onPress={() => void playTrack(tracks[0]!, tracks, 'Ask Geet')}
              />
            ) : null}
            {card.proposal ? (
              <Button
                small
                label={
                  card.proposal.action === 'create' ? t('ask.createPlaylist') : t('ask.addSongs')
                }
                loading={confirming === id}
                onPress={() => void confirm(card.proposal!, id)}
              />
            ) : null}
          </View>
        </View>
      );
    });

  const data = useMemo(() => messages, [messages]);
  if (status !== 'ready')
    return <GateScreen title={t('nav.ask')} gateKey="gate.ask" signedIn={false} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopBar
        title={t('nav.ask')}
        right={
          messages.length > 0 ? (
            <IconButton icon={NotePencil} label={t('ask.newChat')} onPress={newChat} />
          ) : undefined
        }
      />
      <OfflineBanner />
      {/* Android draws edge to edge, so the window does not resize for the keyboard. */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <FlatList
          ref={list}
          data={data}
          keyExtractor={(_, i) => String(i)}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
          // Keeps the latest message in view when the keyboard or a growing input shrinks the list.
          onLayout={() => list.current?.scrollToEnd({ animated: false })}
          contentContainerStyle={{ padding: layout.gutter, gap: 12, flexGrow: 1 }}
          accessibilityLabel={t('ask.conversation')}
          ListEmptyComponent={
            <View style={{ gap: 12, paddingTop: 24 }}>
              <T variant="h2">{t('ask.hello')}</T>
              <T variant="body" color={colors.text2}>
                {t('ask.intro')}
              </T>
              <View style={{ gap: 8, paddingTop: 8 }}>
                {STARTER_KEYS.map((k) => (
                  <Chip key={k} label={t(k)} onPress={() => void send(t(k))} />
                ))}
              </View>
            </View>
          }
          renderItem={({ item, index }) =>
            item.role === 'user' ? (
              <View style={{ alignItems: 'flex-end' }}>
                <View
                  style={{
                    maxWidth: '85%',
                    backgroundColor: colors.accent,
                    borderRadius: radii.sheet,
                    paddingHorizontal: 14,
                    paddingVertical: 9,
                  }}
                >
                  <T variant="body" color={colors.onAccent}>
                    {item.content}
                  </T>
                </View>
              </View>
            ) : (
              <View style={{ alignItems: 'flex-start', gap: 4 }}>
                {item.content ? (
                  <View
                    style={{
                      maxWidth: '92%',
                      backgroundColor: colors.raised,
                      borderRadius: radii.sheet,
                      paddingHorizontal: 14,
                      paddingVertical: 9,
                    }}
                  >
                    <T variant="body" selectable>
                      {item.content}
                    </T>
                  </View>
                ) : null}
                <View style={{ alignSelf: 'stretch' }}>{renderCards(item.cards, index)}</View>
              </View>
            )
          }
          ListFooterComponent={
            busy && !lastIsAssistantWithContent(messages) ? (
              <View
                accessibilityLabel={t('ask.thinking')}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 4 }}
              >
                <Equalizer size={20} />
                <T variant="meta" color={colors.text2}>
                  {t('ask.thinking')}
                </T>
              </View>
            ) : error ? (
              <T variant="meta" color={colors.danger} accessibilityRole="alert">
                {error}
              </T>
            ) : undefined
          }
        />
        {limit === 'low' && remaining !== null ? (
          <T
            variant="caption"
            color={colors.text2}
            style={{ textAlign: 'center', paddingVertical: 4 }}
          >
            {t('ask.left', { n: remaining })}
          </T>
        ) : null}
        {limit === 'none' ? (
          <T
            variant="meta"
            color={colors.text2}
            style={{ textAlign: 'center', paddingVertical: 8 }}
          >
            {t('ask.limit')}
          </T>
        ) : null}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: 8,
            paddingHorizontal: 12,
            paddingTop: 8,
            borderTopWidth: 1,
            borderTopColor: colors.line,
          }}
        >
          <TextInput
            value={input}
            onChangeText={(v) => setInput(v.slice(0, AI_INPUT_MAX))}
            editable={!busy && limit !== 'none'}
            placeholder={t('ask.placeholder')}
            placeholderTextColor={colors.text3}
            accessibilityLabel={t('ask.placeholder')}
            multiline
            style={{
              flex: 1,
              maxHeight: 120,
              minHeight: 44,
              borderRadius: 22,
              backgroundColor: colors.raised,
              color: colors.text,
              paddingHorizontal: 16,
              paddingVertical: 12,
              fontFamily: 'Inter-400',
              fontSize: 16,
            }}
          />
          <IconButton
            icon={ArrowUp}
            label={t('ask.send')}
            onPress={() => void send(input)}
            disabled={!input.trim() || busy || limit === 'none'}
            color={colors.accent}
          />
        </View>
        <T
          variant="caption"
          color={colors.text3}
          style={{ textAlign: 'center', paddingHorizontal: 16, paddingVertical: 6 }}
        >
          {t('ask.disclaimer')}
        </T>
      </KeyboardAvoidingView>
    </View>
  );
}

const lastIsAssistantWithContent = (messages: AiMessage[]): boolean => {
  const last = messages[messages.length - 1];
  return !!last && last.role === 'assistant' && (!!last.content || (last.cards?.length ?? 0) > 0);
};
