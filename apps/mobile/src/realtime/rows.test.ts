import { describe, expect, it } from 'vitest';
import {
  friendsBadge,
  mapMessageRow,
  mergeMessage,
  shouldSendTyping,
  type MessageRow,
} from './rows';

const row = (over: Partial<MessageRow> = {}): MessageRow => ({
  id: 'm1',
  conversation_id: 'c1',
  sender_id: 'u1',
  kind: 'text',
  body: 'hi',
  track_id: null,
  jam_id: null,
  deleted_at: null,
  created_at: '2026-01-01T10:00:00.000Z',
  ...over,
});

describe('mapMessageRow', () => {
  it('maps snake_case to the camelCase model', () => {
    const m = mapMessageRow(row());
    expect(m.senderId).toBe('u1');
    expect(m.conversationId).toBe('c1');
    expect(m.createdAt).toBe('2026-01-01T10:00:00.000Z');
  });
  it('shows "Message deleted" for a soft-deleted row', () => {
    expect(mapMessageRow(row({ deleted_at: '2026-01-01T11:00:00Z' })).body).toBe('Message deleted');
  });
});

describe('mergeMessage', () => {
  it('appends a new text message without a refetch', () => {
    const { list, needsRefetch } = mergeMessage([], 'INSERT', row());
    expect(list).toHaveLength(1);
    expect(needsRefetch).toBe(false);
  });
  it('dedupes the sender echo (POST response then Realtime INSERT)', () => {
    const first = mergeMessage([], 'INSERT', row()).list;
    expect(mergeMessage(first, 'INSERT', row()).list).toHaveLength(1);
  });
  it('asks for a refetch for track and jam cards', () => {
    expect(
      mergeMessage([], 'INSERT', row({ kind: 'track', track_id: 't', body: null })).needsRefetch,
    ).toBe(true);
    expect(
      mergeMessage([], 'INSERT', row({ kind: 'jam', jam_id: 'j', body: null })).needsRefetch,
    ).toBe(true);
  });
  it('soft delete patches in place and keeps the enriched card', () => {
    const base = mergeMessage([], 'INSERT', row({ kind: 'track', track_id: 't', body: null })).list;
    const withCard = [
      { ...base[0]!, track: { id: 't', title: 'T', artist: 'A', durationMs: 1, coverUrl: '' } },
    ];
    const { list } = mergeMessage(
      withCard,
      'UPDATE',
      row({ kind: 'track', track_id: 't', deleted_at: '2026-01-01T12:00:00Z' }),
    );
    expect(list[0]?.deletedAt).toBe('2026-01-01T12:00:00Z');
    expect(list[0]?.body).toBe('Message deleted');
    expect(list[0]?.track?.title).toBe('T');
  });
  it('keeps chronological order for out-of-order arrivals', () => {
    const a = mergeMessage([], 'INSERT', row({ id: 'b', created_at: '2026-01-01T10:05:00Z' })).list;
    const b = mergeMessage(a, 'INSERT', row({ id: 'a', created_at: '2026-01-01T10:01:00Z' })).list;
    expect(b.map((m) => m.id)).toEqual(['a', 'b']);
  });
});

describe('typing and badge', () => {
  it('sends the typing broadcast at most every 2 s', () => {
    expect(shouldSendTyping(0, 1999)).toBe(false);
    expect(shouldSendTyping(0, 2000)).toBe(true);
  });
  it('badge = unread messages + incoming requests', () => {
    expect(friendsBadge([2, 0, 3], 1)).toBe(6);
    expect(friendsBadge([], 0)).toBe(0);
  });
});
