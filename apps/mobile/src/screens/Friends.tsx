import { useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { ChatCircle, UserPlus } from 'phosphor-react-native';
import { errorMessage, type Track } from '@/api';
import { useSession } from '@/auth';
import { useAddFriend } from '@/components/AddFriendSheet';
import { OfflineBanner } from '@/components/Banners';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { GateScreen } from '@/components/GateScreen';
import { useFriendSheet } from '@/components/FriendSheet';
import { IconButton } from '@/components/IconButton';
import { useNotificationsSheet } from '@/components/NotificationsSheet';
import { LoadingRows } from '@/components/Skeleton';
import { T } from '@/components/Text';
import { toast } from '@/components/Toast';
import { TopBar } from '@/components/TopBar';
import { UserRow } from '@/components/UserRow';
import { useLocale } from '@/i18n';
import { listeningAgo, personName } from '@/lib/people';
import { totalUnread } from '@/lib/chat';
import { usePlayerActions } from '@/player/actions';
import type { FriendItem } from '@/shared/social';
import { qk, useActivity, useConversations, useFriends, useSocialApi } from '@/social/hooks';
import { colors, layout } from '@/theme';

type Tab = 'friends' | 'requests';

function SectionTitle({ children }: { children: string }) {
  return (
    <T
      variant="meta"
      color={colors.text2}
      accessibilityRole="header"
      style={{ paddingHorizontal: layout.gutter, paddingTop: 20, paddingBottom: 4 }}
    >
      {children}
    </T>
  );
}

export function FriendsScreen() {
  const { status, api } = useSession();
  const { t } = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const social = useSocialApi();
  const { playTrack } = usePlayerActions();
  const showAdd = useAddFriend((s) => s.show);
  const showFriend = useFriendSheet((s) => s.show);
  const [tab, setTab] = useState<Tab>('friends');
  // Legacy notification links may still request the bell sheet; current notifications open their list.
  const params = useLocalSearchParams<{ tab?: string; bell?: string }>();
  const showBell = useNotificationsSheet((s) => s.show);
  useEffect(() => {
    if (params.tab === 'requests') setTab('requests');
  }, [params.tab]);
  useEffect(() => {
    if (params.bell === '1' && status === 'ready') {
      showBell();
      router.setParams({ bell: undefined });
    }
  }, [params.bell, status, showBell, router]);
  const friends = useFriends();
  const activity = useActivity(tab === 'friends');
  const conversations = useConversations();
  const unreadMessages = totalUnread(conversations.data?.items ?? []);
  const [refreshing, setRefreshing] = useState(false);

  const sorted = useMemo(
    () =>
      [...(friends.data?.friends ?? [])].sort((a, b) =>
        personName(a, '').localeCompare(personName(b, ''), undefined, { sensitivity: 'base' }),
      ),
    [friends.data],
  );
  const listening = activity.data?.items.filter((f) => f.listening) ?? [];
  const incoming = friends.data?.requests ?? [];
  const outgoing = friends.data?.outgoing ?? [];

  if (status !== 'ready')
    return <GateScreen title={t('nav.friends')} gateKey="gate.friends" signedIn={false} />;

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: qk.friends }),
      queryClient.invalidateQueries({ queryKey: qk.conversations }),
    ]);
    setRefreshing(false);
  };

  const listenAlong = async (f: FriendItem) => {
    if (!f.listening) return;
    try {
      const { track } = await api<{ track: Track }>(`/api/tracks/${f.listening.trackId}`);
      await playTrack(track, [track], 'Friends');
    } catch (err) {
      toast(errorMessage(err));
    }
  };

  const respond = async (id: string, action: 'accept' | 'decline' | 'cancel') => {
    try {
      await social.respond(id, action);
      void queryClient.invalidateQueries({ queryKey: qk.friends });
      void queryClient.invalidateQueries({ queryKey: qk.notifications });
    } catch (err) {
      toast(errorMessage(err));
    }
  };

  const messagesButton = (
    <View>
      <IconButton
        icon={ChatCircle}
        label={
          unreadMessages > 0
            ? `${t('chat.title')}, ${t('a11y.unread', { n: unreadMessages })}`
            : t('chat.title')
        }
        onPress={() => router.push('/chat')}
      />
      {unreadMessages > 0 ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: colors.accent,
          }}
        />
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopBar
        title={t('nav.friends')}
        right={
          <View style={{ flexDirection: 'row' }}>
            {messagesButton}
            <IconButton icon={UserPlus} label={t('friends.add')} onPress={showAdd} />
          </View>
        }
      />
      <OfflineBanner />
      <View
        style={{
          flexDirection: 'row',
          gap: 8,
          paddingHorizontal: layout.gutter,
          paddingVertical: 8,
        }}
      >
        <Chip
          label={t('friends.tabFriends')}
          selected={tab === 'friends'}
          onPress={() => setTab('friends')}
        />
        <Chip
          label={
            incoming.length > 0
              ? `${t('friends.tabRequests')} · ${incoming.length}`
              : t('friends.tabRequests')
          }
          selected={tab === 'requests'}
          onPress={() => setTab('requests')}
        />
      </View>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={colors.accent}
          />
        }
      >
        {friends.isLoading ? (
          <LoadingRows count={5} />
        ) : friends.isError ? (
          <EmptyState
            image="error"
            title={t('error.title')}
            sentence={errorMessage(friends.error)}
            action={<Button label={t('action.retry')} onPress={() => void friends.refetch()} />}
          />
        ) : tab === 'friends' ? (
          sorted.length === 0 ? (
            <EmptyState
              title={t('friends.empty')}
              sentence={t('friends.emptyBody')}
              action={<Button label={t('friends.add')} onPress={showAdd} />}
            />
          ) : (
            <>
              {listening.length > 0 ? (
                <>
                  <SectionTitle>{t('friends.listeningNow')}</SectionTitle>
                  {listening.map((f) => (
                    <UserRow
                      key={`l-${f.id}`}
                      user={f}
                      subtitle={`♪ ${f.listening?.trackTitle} · ${f.listening?.artist}`}
                      onPress={() => void listenAlong(f)}
                      label={t('friends.listenAlong', {
                        name: personName(f, t('user.someone')),
                        title: f.listening?.trackTitle ?? '',
                      })}
                      right={
                        <T variant="caption" color={colors.text3}>
                          {t('time.min', {
                            n: listeningAgo(
                              f.listening?.listeningSince ?? new Date().toISOString(),
                            ),
                          })}
                        </T>
                      }
                    />
                  ))}
                </>
              ) : null}
              <SectionTitle>{t('friends.all', { n: sorted.length })}</SectionTitle>
              {sorted.map((f) => (
                <UserRow key={f.id} user={f} onPress={() => showFriend(f)} />
              ))}
            </>
          )
        ) : incoming.length === 0 && outgoing.length === 0 ? (
          <EmptyState title={t('friends.noRequests')} sentence={t('friends.noRequestsBody')} />
        ) : (
          <>
            {incoming.length > 0 ? <SectionTitle>{t('friends.incoming')}</SectionTitle> : null}
            {incoming.map((r) => (
              <UserRow
                key={r.id}
                user={r.user}
                right={
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Button
                      small
                      label={t('friends.accept')}
                      onPress={() => void respond(r.id, 'accept')}
                    />
                    <Button
                      small
                      kind="secondary"
                      label={t('friends.decline')}
                      onPress={() => void respond(r.id, 'decline')}
                    />
                  </View>
                }
                onPress={
                  r.user.username ? () => router.push(`/user/${r.user.username}`) : undefined
                }
              />
            ))}
            {outgoing.length > 0 ? <SectionTitle>{t('friends.sent')}</SectionTitle> : null}
            {outgoing.map((r) => (
              <UserRow
                key={r.id}
                user={r.user}
                subtitle={t('friends.pending')}
                right={
                  <Button
                    small
                    kind="text"
                    label={t('action.cancel')}
                    onPress={() => void respond(r.id, 'cancel')}
                  />
                }
              />
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}
