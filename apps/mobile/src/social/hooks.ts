import { useMemo } from 'react';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { socialApi } from '@/api';
import { useSession } from '@/auth';
import { friendsBadge } from '@/realtime/rows';
import { totalUnread } from '@/lib/chat';

export const qk = {
  friends: ['friends'] as const,
  activity: ['friends', 'activity'] as const,
  conversations: ['conversations'] as const,
  notifications: ['notifications'] as const,
  suggestions: ['suggestions'] as const,
  blocks: ['blocks'] as const,
  messages: (id: string) => ['messages', id] as const,
  profile: (username: string) => ['profile', username] as const,
};

const POLL_MS = 60_000;

export function useSocialApi() {
  const { api } = useSession();
  return useMemo(() => socialApi(api), [api]);
}

function useSignedIn(): boolean {
  return useSession().status === 'ready';
}

export function useFriends() {
  const social = useSocialApi();
  const enabled = useSignedIn();
  return useQuery({
    queryKey: qk.friends,
    queryFn: social.friends,
    enabled,
    refetchInterval: POLL_MS,
  });
}

export function useActivity(enabled = true) {
  const social = useSocialApi();
  const signedIn = useSignedIn();
  return useQuery({
    queryKey: qk.activity,
    queryFn: social.activity,
    enabled: signedIn && enabled,
    refetchInterval: POLL_MS,
  });
}

export function useConversations() {
  const social = useSocialApi();
  const enabled = useSignedIn();
  return useQuery({
    queryKey: qk.conversations,
    queryFn: social.conversations,
    enabled,
    refetchInterval: POLL_MS,
  });
}

export function useNotifications() {
  const social = useSocialApi();
  const enabled = useSignedIn();
  return useQuery({
    queryKey: qk.notifications,
    queryFn: social.notifications,
    enabled,
    refetchInterval: POLL_MS,
  });
}

export function useSuggestions() {
  const social = useSocialApi();
  const enabled = useSignedIn();
  return useQuery({
    queryKey: qk.suggestions,
    queryFn: social.suggestions,
    enabled,
    refetchInterval: POLL_MS,
  });
}

export function useBlocks(
  enabled = true,
): UseQueryResult<{ items: import('@/shared/social').UserSummary[] }> {
  const social = useSocialApi();
  const signedIn = useSignedIn();
  return useQuery({ queryKey: qk.blocks, queryFn: social.blocks, enabled: signedIn && enabled });
}

/** Friends tab badge: unread messages plus incoming friend requests (web AppShell). */
export function useUnreadBadge(): number {
  const friends = useFriends();
  const conversations = useConversations();
  return friendsBadge(
    conversations.data ? [totalUnread(conversations.data.items)] : [],
    friends.data?.requests.length ?? 0,
  );
}

export function useBellCount(): number {
  return useNotifications().data?.unreadCount ?? 0;
}
