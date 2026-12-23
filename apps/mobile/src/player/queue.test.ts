import { describe, expect, it } from 'vitest';
import type { Track } from '@/api';
import * as Q from './queue';

const t = (id: string): Track => ({ id, title: id, artist: 'A' });
const list = ['a', 'b', 'c', 'd', 'e'].map(t);
const seqRng = (vals: number[]) => {
  let i = 0;
  return () => vals[i++ % vals.length]!;
};
const started = () => Q.startQueue(Q.emptyQueue(), list[1]!, list);

describe('queue', () => {
  it('starts in the middle of a list and advances through it', () => {
    let q = started();
    expect(q.current?.id).toBe('b');
    q = Q.advance(q)!;
    expect(q.current?.id).toBe('c');
    expect(Q.retreat(q)?.current?.id).toBe('b');
  });

  it('ends at the last song unless repeat all wraps', () => {
    let q = Q.startQueue(Q.emptyQueue(), list[4]!, list);
    expect(Q.advance(q)).toBeNull();
    q = { ...q, repeat: 'all' };
    expect(Q.advance(q)?.current?.id).toBe('a');
    expect(Q.peekNext(q)?.wrapped).toBe(true);
  });

  it('plays the user queue before the context and does not move the context', () => {
    let q = started();
    q = Q.addToQueue(q, t('x'));
    q = Q.addToQueue(q, t('y'));
    q = Q.playNext(q, t('n'));
    expect(q.userQueue.map((i) => i.track.id)).toEqual(['n', 'x', 'y']);
    q = Q.advance(q)!;
    expect(q.current?.id).toBe('n');
    expect(q.currentFromUser).toBe(true);
    expect(q.contextIndex).toBe(1);
    q = Q.advance(Q.advance(q)!)!;
    expect(q.current?.id).toBe('y');
    expect(Q.advance(q)?.current?.id).toBe('c');
  });

  it('reorders and removes user queue items by key', () => {
    let q = started();
    ['x', 'y', 'z'].forEach((id) => (q = Q.addToQueue(q, t(id))));
    q = Q.reorderQueue(q, 2, 0);
    expect(q.userQueue.map((i) => i.track.id)).toEqual(['z', 'x', 'y']);
    q = Q.removeFromQueue(q, q.userQueue[1]!.key);
    expect(q.userQueue.map((i) => i.track.id)).toEqual(['z', 'y']);
    expect(Q.reorderQueue(q, 5, 0)).toBe(q);
  });

  it('clear queue keeps the current song and context', () => {
    let q = Q.addToQueue(started(), t('x'));
    q = Q.clearQueue(q);
    expect(q.userQueue).toHaveLength(0);
    expect(q.current?.id).toBe('b');
    expect(Q.remainingContext(q).map((r) => r.track.id)).toEqual(['c', 'd', 'e']);
  });

  it('appends recommendations after the context and ignores duplicates', () => {
    const q = started();
    const extended = Q.appendContext(q, [t('b'), t('f'), t('f'), t('g')]);
    expect(extended.context.map((track) => track.id)).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g']);
    expect(extended.original.map((track) => track.id)).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g']);
    expect(Q.peekNext(extended)?.track.id).toBe('c');
    expect(Q.appendContext(extended, [t('f')])).toBe(extended);

    const atEnd = Q.startQueue(Q.emptyQueue(), list[4]!, list);
    const continued = Q.appendContext(atEnd, [t('a')]);
    expect(Q.advance(continued)?.current?.id).toBe('a');
  });

  it('shuffle reorders only what is left, and off restores the original order', () => {
    let q = started();
    q = Q.setShuffle(q, true, seqRng([0, 0, 0]));
    expect(q.context.slice(0, 2).map((x) => x.id)).toEqual(['a', 'b']);
    expect(new Set(q.context.map((x) => x.id))).toEqual(new Set(['a', 'b', 'c', 'd', 'e']));
    expect(q.context.slice(2).map((x) => x.id)).not.toEqual(['c', 'd', 'e']);
    q = Q.advance(q)!;
    q = Q.setShuffle(q, false);
    expect(q.context.map((x) => x.id)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(q.original[q.contextIndex]!.id).toBe(q.current?.id);
  });

  it('keeps shuffle on when a new list starts', () => {
    const q = Q.setShuffle(started(), true);
    const next = Q.startQueue(q, list[0]!, list);
    expect(next.shuffle).toBe(true);
    expect(next.context[0]!.id).toBe('a');
  });

  it('jumps to a song in Next from', () => {
    const q = Q.jumpToContext(started(), 3)!;
    expect(q.current?.id).toBe('d');
    expect(Q.jumpToContext(q, 99)).toBeNull();
  });

  it('cycles repeat off, all, one', () => {
    expect(Q.cycleRepeat('off')).toBe('all');
    expect(Q.cycleRepeat('all')).toBe('one');
    expect(Q.cycleRepeat('one')).toBe('off');
  });

  it('round-trips through persistence with fresh keys', () => {
    const q = Q.addToQueue(started(), t('x'));
    const back = Q.fromPersisted(Q.toPersisted(q, 12_000, 'Search'));
    expect(back.current?.id).toBe('b');
    expect(back.userQueue.map((i) => i.track.id)).toEqual(['x']);
  });
});
