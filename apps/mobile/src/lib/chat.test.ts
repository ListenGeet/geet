import { describe, expect, it } from 'vitest';
import type { ChatMessageItem } from '@/shared/social';
import {
  conversationPreview,
  dayLabel,
  seenMessageId,
  threadRows,
  totalUnread,
  trackIdFromGeetLink,
} from './chat';

const msg = (
  id: string,
  senderId: string,
  createdAt: string,
  over: Partial<ChatMessageItem> = {},
): ChatMessageItem => ({
  id,
  conversationId: 'c',
  senderId,
  kind: 'text',
  body: id,
  trackId: null,
  jamId: null,
  deletedAt: null,
  createdAt,
  ...over,
});

describe('threadRows', () => {
  it('groups consecutive messages from one sender within 2 minutes', () => {
    const rows = threadRows([
      msg('a', 'me', '2026-01-01T10:00:00Z'),
      msg('b', 'me', '2026-01-01T10:01:30Z'),
      msg('c', 'me', '2026-01-01T10:05:00Z'),
    ]);
    expect(rows.map((r) => [r.startsGroup, r.endsGroup])).toEqual([
      [true, false],
      [false, true],
      [true, true],
    ]);
  });
  it('a different sender always starts a new group', () => {
    const rows = threadRows([
      msg('a', 'me', '2026-01-01T10:00:00Z'),
      msg('b', 'them', '2026-01-01T10:00:10Z'),
    ]);
    expect(rows[1]?.startsGroup).toBe(true);
    expect(rows[0]?.endsGroup).toBe(true);
  });
  it('puts a day separator above the first message of each day', () => {
    const rows = threadRows([
      msg('a', 'me', '2026-01-01T10:00:00'),
      msg('b', 'me', '2026-01-01T10:00:30'),
      msg('c', 'me', '2026-01-02T10:00:00'),
    ]);
    expect(rows.map((r) => r.dayStart !== null)).toEqual([true, false, true]);
  });
});

describe('seen', () => {
  const list = [
    msg('a', 'me', '2026-01-01T10:00:00Z'),
    msg('b', 'them', '2026-01-01T10:01:00Z'),
    msg('c', 'me', '2026-01-01T10:02:00Z'),
  ];
  it('sits under my last message once the other person read up to it', () => {
    expect(seenMessageId(list, 'me', '2026-01-01T10:03:00Z')).toBe('c');
  });
  it('is hidden while my last message is unread', () => {
    expect(seenMessageId(list, 'me', '2026-01-01T10:01:30Z')).toBeNull();
  });
  it('is hidden when the other person has never read', () => {
    expect(seenMessageId(list, 'me', null)).toBeNull();
  });
});

describe('labels', () => {
  const now = new Date(2026, 0, 10, 12, 0, 0);
  it('today, yesterday, then a date', () => {
    expect(dayLabel(new Date(2026, 0, 10, 8).toISOString(), now).kind).toBe('today');
    expect(dayLabel(new Date(2026, 0, 9, 23).toISOString(), now).kind).toBe('yesterday');
    expect(dayLabel(new Date(2026, 0, 2, 9).toISOString(), now).kind).toBe('date');
  });
  const labels = { jamInvite: 'Jam invite', deleted: 'Message deleted', song: 'Song' };
  it('conversation preview per kind', () => {
    const base = { id: 'x', senderId: 'u', createdAt: '' };
    expect(conversationPreview({ ...base, kind: 'text', body: 'hey' }, labels)).toBe('hey');
    expect(
      conversationPreview({ ...base, kind: 'track', body: null, trackTitle: 'Tu' }, labels),
    ).toBe('♪ Tu');
    expect(conversationPreview({ ...base, kind: 'jam', body: null }, labels)).toBe('Jam invite');
    expect(conversationPreview(null, labels)).toBe('');
  });
  it('sums unread', () => {
    expect(totalUnread([{ unreadCount: 2 }, { unreadCount: 5 }])).toBe(7);
  });
  it('only listengeet.com track links become cards', () => {
    const id = '0b9e5a2c-1111-4222-8333-444455556666';
    expect(trackIdFromGeetLink(`listen https://listengeet.com/t/${id}`)).toBe(id);
    expect(trackIdFromGeetLink(`https://evil.example/t/${id}`)).toBeNull();
  });
});
