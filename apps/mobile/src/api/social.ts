/**
 * Friends, chat, notifications, suggestions, presence, reports and public profiles.
 * Shapes come from apps/api/src/app/api/** and apps/api/src/lib/social-repo.ts (the code wins
 * over docs/15, see docs/GAP_LIST.md rows 27 to 36).
 */
import type {
  ChatMessageItem,
  ConversationItem,
  FriendItem,
  FriendRequestItem,
  NotificationItem,
  SignInDeviceItem,
  SuggestionItem,
  UserSummary,
} from '@/shared/social';
import type { Api } from './client';

/** GET /api/friends: `requests` are incoming, `outgoing` are the ones I sent. */
export interface FriendsResponse {
  friends: FriendItem[];
  requests: FriendRequestItem[];
  outgoing: FriendRequestItem[];
}

/** GET /api/users/{username}: no id and nothing private (apps/api repo.publicProfile). */
export interface PublicProfile {
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
}

export type FriendRequestStatus = 'sent' | 'already_friends' | 'pending' | 'ignored';

export interface MessagesPage {
  items: ChatMessageItem[];
  nextCursor: string | null;
  otherReadAt: string | null;
}

export type ReportReason =
  'Copyright' | 'Wrong or misleading info' | 'Offensive or hateful' | 'Spam' | 'Other';
/** Fixed list from docs/11 and apps/api/.../reports/route.ts. */
export const REPORT_REASONS: readonly ReportReason[] = [
  'Copyright',
  'Wrong or misleading info',
  'Offensive or hateful',
  'Spam',
  'Other',
];
export const REPORT_NOTE_MAX = 500;

export const socialApi = (api: Api) => ({
  friends: () => api<FriendsResponse>('/api/friends'),
  activity: () => api<{ items: FriendItem[] }>('/api/friends/activity'),
  sendRequest: (username: string) =>
    api<{ ok: boolean; status: FriendRequestStatus }>('/api/friends/requests', {
      method: 'POST',
      body: { username },
    }),
  respond: (requestId: string, action: 'accept' | 'decline' | 'cancel') =>
    api<{ ok: boolean }>(`/api/friends/requests/${requestId}`, {
      method: 'PATCH',
      body: { action },
    }),
  removeFriend: (profileId: string) =>
    api<{ ok: boolean }>(`/api/friends/${profileId}`, { method: 'DELETE' }),

  blocks: () => api<{ items: UserSummary[] }>('/api/blocks'),
  block: (profileId: string) =>
    api<{ ok: boolean }>(`/api/blocks/${profileId}`, { method: 'POST' }),
  unblock: (profileId: string) =>
    api<{ ok: boolean }>(`/api/blocks/${profileId}`, { method: 'DELETE' }),

  publicProfile: (username: string) =>
    api<PublicProfile>(`/api/users/${encodeURIComponent(username)}`),

  conversations: () => api<{ items: ConversationItem[] }>('/api/conversations'),
  /** Get or create the one conversation with a friend. */
  openConversation: (withId: string) =>
    api<{ id: string }>('/api/conversations', { method: 'POST', body: { withId } }),
  messages: (conversationId: string, cursor?: string | null) =>
    api<MessagesPage>(
      `/api/conversations/${conversationId}/messages${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`,
    ),
  sendText: (conversationId: string, body: string) =>
    api<ChatMessageItem>(`/api/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: { kind: 'text', body },
    }),
  sendTrack: (conversationId: string, trackId: string) =>
    api<ChatMessageItem>(`/api/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: { kind: 'track', trackId },
    }),
  sendJam: (conversationId: string, jamId: string) =>
    api<ChatMessageItem>(`/api/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: { kind: 'jam', jamId },
    }),
  deleteMessage: (messageId: string) =>
    api<{ ok: boolean }>(`/api/messages/${messageId}`, { method: 'DELETE' }),
  markRead: (conversationId: string) =>
    api<{ ok: boolean }>(`/api/conversations/${conversationId}/read`, { method: 'POST', body: {} }),

  notifications: () =>
    api<{ items: NotificationItem[]; unreadCount: number }>('/api/notifications'),
  markNotificationsRead: () => api<{ ok: boolean }>('/api/notifications/read', { method: 'POST' }),
  suggestions: () => api<{ items: SuggestionItem[] }>('/api/suggestions'),
  devices: () => api<{ items: SignInDeviceItem[] }>('/api/devices'),
  signOutOthers: () =>
    api<{ ok: true; revokedCount: number }>('/api/devices/sign-out-others', {
      method: 'POST',
    }),

  suggest: (input: { toIds: string[]; trackId: string; note?: string }) =>
    api<{ ok: boolean; sentCount: number }>('/api/suggestions', { method: 'POST', body: input }),

  /** Server throttles this to once per 20 s per user and answers `{throttled: true}`. */
  presence: (trackId: string | null) =>
    api<{ ok: boolean; throttled?: boolean }>('/api/presence', {
      method: 'POST',
      body: { trackId },
    }),

  /** Songs only (kind `song`). The copyright form with claimant details is a profile-phase screen. */
  reportSong: (input: { trackId: string; reason: ReportReason; note?: string }) =>
    api<{ submitted: boolean; reference?: string }>('/api/reports', {
      method: 'POST',
      body: { kind: 'song', ...input },
    }),
});
