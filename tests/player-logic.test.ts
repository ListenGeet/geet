import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAutoQueue,
  pickNextIndex,
  pickPreviousIndex,
  restoredPosition,
  shouldCountWarmStream,
  shouldCutGuestPreview,
} from '../src/lib/player-logic';

test('queue next and repeat', () => {
  assert.equal(pickNextIndex(3, 1, { shuffle: false, repeat: 'off' }), 2);
  assert.equal(pickNextIndex(3, 2, { shuffle: false, repeat: 'off' }), -1);
  assert.equal(pickNextIndex(3, 2, { shuffle: false, repeat: 'all' }), 0);
  assert.equal(pickNextIndex(0, -1, { shuffle: false, repeat: 'all' }), -1);
});

test('shuffle skips played tracks and restarts only with repeat all', () => {
  const random = () => 0;
  assert.equal(
    pickNextIndex(4, 0, { shuffle: true, repeat: 'off', played: new Set([0, 1, 3]), random }),
    2,
  );
  assert.equal(
    pickNextIndex(3, 2, { shuffle: true, repeat: 'off', played: new Set([0, 1, 2]), random }),
    -1,
  );
  assert.equal(
    pickNextIndex(3, 2, { shuffle: true, repeat: 'all', played: new Set([0, 1, 2]), random }),
    0,
  );
});

test('previous uses history and stays put without history', () => {
  assert.equal(pickPreviousIndex([0, 2], 3), 2);
  assert.equal(pickPreviousIndex([], 3), 3);
});

test('guest preview cuts at 40 seconds but saved tracks and members continue', () => {
  assert.equal(shouldCutGuestPreview({ signedIn: false, savedOffline: false, position: 39.5 }), false);
  assert.equal(shouldCutGuestPreview({ signedIn: false, savedOffline: false, position: 39.6 }), true);
  assert.equal(shouldCutGuestPreview({ signedIn: false, savedOffline: true, position: 60 }), false);
  assert.equal(shouldCutGuestPreview({ signedIn: true, savedOffline: false, position: 60 }), false);
});

test('warm cached streams count only for signed-in listeners', () => {
  assert.equal(shouldCountWarmStream({ signedIn: true, cached: true }), true);
  assert.equal(shouldCountWarmStream({ signedIn: false, cached: true }), false);
  assert.equal(shouldCountWarmStream({ signedIn: true, cached: false }), false);
});

test('resume uses a positive saved position and defaults to zero', () => {
  assert.equal(restoredPosition(18), 18);
  assert.equal(restoredPosition(0), 0);
  assert.equal(restoredPosition(null), 0);
  assert.equal(restoredPosition(-2), 0);
});

test('auto-queue requires an online signed-in listener with autoplay enabled', () => {
  const base = { signedIn: true, autoplay: true, hasEndedHandler: false, online: true, extending: false };
  assert.equal(canAutoQueue(base), true);
  assert.equal(canAutoQueue({ ...base, signedIn: false }), false);
  assert.equal(canAutoQueue({ ...base, hasEndedHandler: true }), false);
  assert.equal(canAutoQueue({ ...base, online: false }), false);
  assert.equal(canAutoQueue({ ...base, extending: true }), false);
});
