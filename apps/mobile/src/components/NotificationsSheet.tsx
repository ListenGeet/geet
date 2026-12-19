import { useEffect } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { create } from 'zustand';
import { errorMessage, type Track } from '@/api';
import { useLocale, type StringKey } from '@/i18n';
import { personName, relativeTime } from '@/lib/people';
import { usePlayerActions } from '@/player/actions';
import type { NotificationItem } from '@/shared/social';
import { qk, useNotifications, useSocialApi } from '@/social/hooks';
import { colors } from '@/theme';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { EmptyState } from './EmptyState';
import { Sheet } from './Sheet';
import { LoadingRows } from './Skeleton';
import { T } from './Text';
import { toast } from './Toast';

interface State {
  open: boolean;
  show: () => void;
  close: () => void;
}
export const useNotificationsSheet = create<State>((set) => ({
  open: false,
  show: () => set({ open: true }),
  close: () => set({ open: false }),
}));

const TEXT: Record<NotificationItem['kind'], StringKey> = {
  friend_request: 'notif.friendRequest',
  request_accepted: 'notif.accepted',
  suggestion: 'notif.suggestion',
  jam_invite: 'notif.jamInvite',
};

/** Bell sheet (doc 07): newest first, opening marks everything read. */
export function NotificationsHost() {
  const { open, close } = useNotificationsSheet();
  const { t } = useLocale();
  const router = useRouter();
  const social = useSocialApi();
  const queryClient = useQueryClient();
  const { playTrack } = usePlayerActions();
  const list = useNotifications();
  const unread = list.data?.unreadCount ?? 0;

  useEffect(() => {
    if (!open || unread === 0) return;
    // Mark read once the sheet has been open a moment, keeping the unread dots visible on first paint.
    const id = setTimeout(() => {
      void social
        .markNotificationsRead()
        .then(() => queryClient.invalidateQueries({ queryKey: qk.notifications }))
        .catch(() => undefined);
    }, 1200);
    return () => clearTimeout(id);
  }, [open, unread, social, queryClient]);

  const respond = async (n: NotificationItem, action: 'accept' | 'decline') => {
    if (!n.referenceId) return;
    try {
      await social.respond(n.referenceId, action);
      void queryClient.invalidateQueries({ queryKey: qk.friends });
      void queryClient.invalidateQueries({ queryKey: qk.notifications });
    } catch (err) {
      toast(errorMessage(err));
    }
  };

  const openItem = (n: NotificationItem) => {
    if (n.kind === 'suggestion' && n.track) {
      close();
      const track = n.track as Track;
      void playTrack(track, [track], 'Suggestion');
    } else if (n.kind === 'jam_invite' && n.referenceId) {
      close();
      router.push(`/jam/join/${n.referenceId}`);
    } else if (n.kind === 'request_accepted' && n.actor.username) {
      close();
      router.push(`/user/${n.actor.username}`);
    }
  };

  const ago = (iso: string) => {
    const r = relativeTime(iso);
    return r.unit === 'now' ? t('time.now') : t(`time.${r.unit}` as StringKey, { n: r.n });
  };

  return (
    <Sheet open={open} onClose={close} label={t('notif.title')}>
      <View style={{ maxHeight: 560 }}>
        <T variant="h2" style={{ paddingHorizontal: 24, paddingBottom: 8 }}>
          {t('notif.title')}
        </T>
        <ScrollView>
          {list.isLoading ? (
            <LoadingRows count={4} />
          ) : (list.data?.items.length ?? 0) === 0 ? (
            <EmptyState title={t('notif.empty')} sentence={t('notif.emptyBody')} />
          ) : (
            list.data?.items.map((n) => {
              const name = personName(n.actor, t('user.someone'));
              const unreadItem = !n.readAt;
              const text = t(TEXT[n.kind], {
                name,
                title: n.track ? `${n.track.title} · ${n.track.artist}` : '',
              });
              return (
                <Pressable
                  key={n.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${text}, ${ago(n.createdAt)}`}
                  onPress={() => openItem(n)}
                  style={({ pressed }) => ({
                    paddingHorizontal: 24,
                    paddingVertical: 12,
                    flexDirection: 'row',
                    gap: 12,
                    alignItems: 'flex-start',
                    backgroundColor: pressed ? colors.raised : 'transparent',
                  })}
                >
                  <Avatar uri={n.actor.avatarUrl} name={name} id={n.actor.id} size={40} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <T variant="body">{text}</T>
                    <T variant="caption" color={colors.text3}>
                      {ago(n.createdAt)}
                    </T>
                    {n.kind === 'friend_request' && n.referenceId ? (
                      <View style={{ flexDirection: 'row', gap: 8, paddingTop: 4 }}>
                        <Button
                          small
                          label={t('friends.accept')}
                          onPress={() => void respond(n, 'accept')}
                        />
                        <Button
                          small
                          kind="secondary"
                          label={t('friends.decline')}
                          onPress={() => void respond(n, 'decline')}
                        />
                      </View>
                    ) : null}
                  </View>
                  {unreadItem ? (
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
          )}
        </ScrollView>
      </View>
    </Sheet>
  );
}
