/**
 * Realtime rows -> app models. Supabase `postgres_changes` send raw snake_case rows.
 * (The web chat page casts them straight to the camelCase model; the mobile app maps them.)
 */
import type { ChatMessageItem } from '@/shared/social';

export interface MessageRow {
  id: string;
  conversation_id: string;
  sender_id: string;
  kind: 'text' | 'track' | 'jam';
  body: string | null;
  track_id: string | null;
  jam_id: string | null;
  deleted_at: string | null;
  created_at: string;
}

export const DELETED_BODY = 'Message deleted';

export function mapMessageRow(row: MessageRow): ChatMessageItem {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    kind: row.kind,
    body: row.deleted_at ? DELETED_BODY : row.body,
    trackId: row.track_id,
    jamId: row.jam_id,
    deletedAt: row.deleted_at,
    createdAt: row.created_at,
    track: null,
    jam: null,
  };
}

/**
 * Merges a Realtime message into a chronological list. INSERT appends (deduped by id, because the
 * sender also gets the row back from the POST response); UPDATE (soft delete) patches in place and
 * keeps the enriched track/jam card. Returns `needsRefetch` for track/jam messages, whose cards
 * (title, cover, member count) only the API can build.
 */
export function mergeMessage(
  list: ChatMessageItem[],
  event: 'INSERT' | 'UPDATE' | 'DELETE',
  row: MessageRow,
): { list: ChatMessageItem[]; needsRefetch: boolean } {
  if (event === 'DELETE') return { list: list.filter((m) => m.id !== row.id), needsRefetch: false };
  const mapped = mapMessageRow(row);
  const at = list.findIndex((m) => m.id === row.id);
  if (at >= 0) {
    const old = list[at]!;
    const next = list.slice();
    next[at] = { ...old, body: mapped.body, deletedAt: mapped.deletedAt };
    return { list: next, needsRefetch: false };
  }
  const next = [...list, mapped].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return { list: next, needsRefetch: mapped.kind !== 'text' && !mapped.deletedAt };
}

export const TYPING_SEND_GAP_MS = 2000;
export const TYPING_SHOW_MS = 2500;

/** Throttle for the typing broadcast: at most one event every 2 s while the field changes. */
export const shouldSendTyping = (lastSentAt: number, now: number): boolean =>
  now - lastSentAt >= TYPING_SEND_GAP_MS;

/** Unread badge on the Friends tab: unread messages plus incoming requests (web AppShell). */
export const friendsBadge = (unreadCounts: number[], incomingRequests: number): number =>
  unreadCounts.reduce((sum, n) => sum + n, 0) + incomingRequests;
