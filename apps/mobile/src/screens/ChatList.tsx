import { useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { errorMessage } from '@/api';
import { OfflineBanner } from '@/components/Banners';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { LoadingRows } from '@/components/Skeleton';
import { T } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { UserRow } from '@/components/UserRow';
import { useLocale, type StringKey } from '@/i18n';
import { conversationPreview } from '@/lib/chat';
import { personName, relativeTime } from '@/lib/people';
import { useChannel } from '@/realtime';
import { qk, useConversations } from '@/social/hooks';
import { colors } from '@/theme';

/** Conversation list (doc 07): newest first, unread count, one Realtime channel for new messages. */
export function ChatListScreen() {
  const { t } = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const list = useConversations();
  const [refreshing, setRefreshing] = useState(false);

  // RLS limits this stream to messages in my own conversations, so no filter is needed.
  useChannel({
    name: 'chat-list',
    setup: (channel) => {
      channel.on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        () => void queryClient.invalidateQueries({ queryKey: qk.conversations }),
      );
    },
    onResync: () => void queryClient.invalidateQueries({ queryKey: qk.conversations }),
  });

  const ago = (iso: string | null) => {
    if (!iso) return '';
    const r = relativeTime(iso);
    return r.unit === 'now' ? t('time.now') : t(`time.${r.unit}` as StringKey, { n: r.n });
  };
  const items = list.data?.items ?? [];
  const labels = {
    jamInvite: t('chat.jamInvite'),
    deleted: t('chat.deleted'),
    song: t('chat.song'),
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopBar back title={t('chat.title')} />
      <OfflineBanner />
      {list.isLoading ? (
        <LoadingRows count={6} />
      ) : list.isError ? (
        <EmptyState
          image="error"
          title={t('error.title')}
          sentence={errorMessage(list.error)}
          action={<Button label={t('action.retry')} onPress={() => void list.refetch()} />}
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(c) => c.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor={colors.accent}
              onRefresh={async () => {
                setRefreshing(true);
                await list.refetch();
                setRefreshing(false);
              }}
            />
          }
          ListEmptyComponent={
            <EmptyState
              title={t('chat.empty')}
              sentence={t('chat.emptyBody')}
              action={
                <Button label={t('chat.findFriends')} onPress={() => router.replace('/friends')} />
              }
            />
          }
          renderItem={({ item }) => {
            const name = personName(item.participant, t('user.someone'));
            const preview = conversationPreview(item.lastMessage, labels);
            return (
              <UserRow
                user={item.participant}
                subtitle={preview || null}
                onPress={() => router.push(`/chat/${item.id}`)}
                label={
                  item.unreadCount > 0
                    ? `${name}, ${preview}, ${t('a11y.unread', { n: item.unreadCount })}`
                    : `${name}, ${preview}`
                }
                right={
                  <View style={{ alignItems: 'flex-end', gap: 6 }}>
                    <T variant="caption" color={colors.text3}>
                      {ago(item.lastMessageAt)}
                    </T>
                    {item.unreadCount > 0 ? (
                      <View
                        style={{
                          minWidth: 20,
                          height: 20,
                          borderRadius: 10,
                          paddingHorizontal: 6,
                          backgroundColor: colors.accent,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <T
                          variant="caption"
                          color={colors.onAccent}
                          style={{ fontFamily: 'Inter-700' }}
                        >
                          {item.unreadCount > 99 ? '99+' : String(item.unreadCount)}
                        </T>
                      </View>
                    ) : null}
                  </View>
                }
              />
            );
          }}
        />
      )}
    </View>
  );
}
