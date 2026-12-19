/** Chat thread layout rules from: grouping within 2 minutes, day separators, "Seen". */
import type { ChatMessageItem, ConversationItem } from '@/shared/social';

export const GROUP_GAP_MS = 2 * 60 * 1000;

export interface ThreadRow {
  message: ChatMessageItem;
  /** Starts a new run from the same sender: normal spacing instead of the 2 px group spacing. */
  startsGroup: boolean;
  /** Last message of a run: shows the time under the bubble. */
  endsGroup: boolean;
  /** A day separator goes above this row. */
  dayStart: string | null;
}

const dayKey = (iso: string): string => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

export function threadRows(messages: ChatMessageItem[]): ThreadRow[] {
  return messages.map((message, i) => {
    const prev = messages[i - 1];
    const next = messages[i + 1];
    const close = (a: ChatMessageItem, b: ChatMessageItem) =>
      a.senderId === b.senderId &&
      dayKey(a.createdAt) === dayKey(b.createdAt) &&
      Math.abs(new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) <= GROUP_GAP_MS;
    return {
      message,
      startsGroup: !prev || !close(prev, message),
      endsGroup: !next || !close(message, next),
      dayStart:
        !prev || dayKey(prev.createdAt) !== dayKey(message.createdAt) ? message.createdAt : null,
    };
  });
}

/** "Seen" sits under my last message once the other person has read up to it. */
export function seenMessageId(
  messages: ChatMessageItem[],
  myId: string | null | undefined,
  otherReadAt: string | null,
): string | null {
  if (!myId || !otherReadAt) return null;
  const readAt = new Date(otherReadAt).getTime();
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i]!;
    if (m.senderId !== myId) continue;
    return new Date(m.createdAt).getTime() <= readAt && !m.deletedAt ? m.id : null;
  }
  return null;
}

export type DayLabel = { kind: 'today' } | { kind: 'yesterday' } | { kind: 'date'; date: Date };

export function dayLabel(iso: string, now: Date = new Date()): DayLabel {
  const d = new Date(iso);
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((startOf(now) - startOf(d)) / 86_400_000);
  if (diff === 0) return { kind: 'today' };
  if (diff === 1) return { kind: 'yesterday' };
  return { kind: 'date', date: d };
}

/** Conversation list preview: `♪ Song title` for a track, "Jam invite" for a jam (doc 07). */
export function conversationPreview(
  last: ConversationItem['lastMessage'],
  labels: { jamInvite: string; deleted: string; song: string },
): string {
  if (!last) return '';
  if (last.kind === 'track')
    return `♪ ${last.trackTitle ?? labels.song}${last.trackArtist ? ` · ${last.trackArtist}` : ''}`;
  if (last.kind === 'jam') return labels.jamInvite;
  return last.body ?? labels.deleted;
}

export const totalUnread = (items: Pick<ConversationItem, 'unreadCount'>[]): number =>
  items.reduce((sum, c) => sum + c.unreadCount, 0);

/** Only geet links turn into cards; everything else stays plain text (doc 07). */
export function trackIdFromGeetLink(text: string): string | null {
  const m = /https?:\/\/(?:www\.)?listengeet\.com\/t\/([0-9a-f-]{36})/i.exec(text);
  return m?.[1] ?? null;
}
