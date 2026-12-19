import { useEffect } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { errorMessage, type Track } from '@/api';
import { useSession } from '@/auth';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { GateScreen } from '@/components/GateScreen';
import { LoadingRows } from '@/components/Skeleton';
import { T } from '@/components/Text';
import { toast } from '@/components/Toast';
import { TopBar } from '@/components/TopBar';
import { useLocale, type StringKey } from '@/i18n';
import { personName, relativeTime } from '@/lib/people';
import { usePlayerActions } from '@/player/actions';
import type { NotificationItem } from '@/shared/social';
import { qk, useNotifications, useSocialApi } from '@/social/hooks';
import { colors, layout } from '@/theme';

const TEXT: Record<NotificationItem['kind'], StringKey> = {
  friend_request: 'notif.friendRequest',
  request_accepted: 'notif.accepted',
  suggestion: 'notif.suggestion',
  jam_invite: 'notif.jamInvite',
};

export function NotificationsScreen() {
  const { status } = useSession();
  const { t } = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const social = useSocialApi();
  const list = useNotifications();
  const { playTrack } = usePlayerActions();

  useEffect(() => {
    if (status !== 'ready' || !list.data?.unreadCount) return;
    void social
      .markNotificationsRead()
      .then(() => queryClient.invalidateQueries({ queryKey: qk.notifications }))
      .catch(() => undefined);
  }, [list.data?.unreadCount, queryClient, social, status]);

  if (status !== 'ready') {
    return <GateScreen title={t('notif.title')} gateKey="gate.friends" signedIn={false} />;
  }

  const ago = (iso: string) => {
    const r = relativeTime(iso);
    return r.unit === 'now' ? t('time.now') : t(`time.${r.unit}` as StringKey, { n: r.n });
  };
  const respond = async (item: NotificationItem, action: 'accept' | 'decline') => {
    if (!item.referenceId) return;
    try {
      await social.respond(item.referenceId, action);
      void queryClient.invalidateQueries({ queryKey: qk.friends });
      void queryClient.invalidateQueries({ queryKey: qk.notifications });
    } catch (error) {
      toast(errorMessage(error));
    }
  };
  const openItem = (item: NotificationItem) => {
    if (item.kind === 'suggestion' && item.track) {
      const track = item.track as Track;
      void playTrack(track, [track], 'Suggestion');
    } else if (item.kind === 'jam_invite' && item.referenceId) {
      router.push(`/jam/join/${item.referenceId}`);
    } else if (item.kind === 'request_accepted' && item.actor.username) {
      router.push(`/user/${item.actor.username}`);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopBar title={t('notif.title')} back />
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={list.isRefetching}
            onRefresh={() => void list.refetch()}
            tintColor={colors.accent}
          />
        }
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        {list.isLoading ? (
          <LoadingRows count={4} />
        ) : list.isError ? (
          <EmptyState
            image="error"
            title={t('error.title')}
            sentence={errorMessage(list.error)}
            action={<Button label={t('action.retry')} onPress={() => void list.refetch()} />}
          />
        ) : list.data?.items.length ? (
          list.data.items.map((item) => {
            const name = personName(item.actor, t('user.someone'));
            const message = t(TEXT[item.kind], {
              name,
              title: item.track ? `${item.track.title} · ${item.track.artist}` : '',
            });
            const actionable =
              (item.kind === 'suggestion' && !!item.track) ||
              (item.kind === 'jam_invite' && !!item.referenceId) ||
              (item.kind === 'request_accepted' && !!item.actor.username);
            return (
              <Pressable
                key={item.id}
                accessibilityRole={actionable ? 'button' : undefined}
                accessibilityLabel={`${message}, ${ago(item.createdAt)}`}
                disabled={!actionable}
                onPress={() => openItem(item)}
                style={({ pressed }) => ({
                  minHeight: 64,
                  paddingHorizontal: layout.gutter,
                  paddingVertical: 12,
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  gap: 12,
                  backgroundColor: pressed ? colors.raised : 'transparent',
                })}
              >
                <Avatar uri={item.actor.avatarUrl} name={name} id={item.actor.id} size={40} />
                <View style={{ flex: 1, gap: 4 }}>
                  <T variant="body">{message}</T>
                  <T variant="caption" color={colors.text3}>
                    {ago(item.createdAt)}
                  </T>
                  {item.kind === 'friend_request' && item.referenceId ? (
                    <View style={{ flexDirection: 'row', gap: 8, paddingTop: 4 }}>
                      <Button
                        small
                        label={t('friends.accept')}
                        onPress={() => void respond(item, 'accept')}
                      />
                      <Button
                        small
                        kind="secondary"
                        label={t('friends.decline')}
                        onPress={() => void respond(item, 'decline')}
                      />
                    </View>
                  ) : null}
                </View>
                {!item.readAt ? (
                  <View
                    accessibilityLabel={t('notif.unread')}
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: colors.accent,
                      marginTop: 6,
                    }}
                  />
                ) : null}
              </Pressable>
            );
          })
        ) : (
          <EmptyState title={t('notif.empty')} sentence={t('notif.emptyBody')} />
        )}
      </ScrollView>
    </View>
  );
}
