import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playOutcome, istDay } from '../src/server/recommend';

const o = (l: number, d: number, r: 'ended' | 'switch' | 'hide') => playOutcome(l, d, r);

test('ended is completed and final', () =>
  assert.deepEqual(o(200, 200, 'ended'), { outcome: 'completed', listened: 200, final: true }));
test('>=90% on switch is completed', () => assert.equal(o(180, 200, 'switch').outcome, 'completed'));
test('quick switch is skipped', () => assert.equal(o(5, 200, 'switch').outcome, 'skipped'));
test('switch at 29s of long song is skipped, 30s is partial', () => {
  assert.equal(o(29, 300, 'switch').outcome, 'skipped');
  assert.equal(o(30, 300, 'switch').outcome, 'partial');
});
test('short song: skip threshold is half its length', () => {
  assert.equal(o(9, 20, 'switch').outcome, 'skipped');
  assert.equal(o(10, 20, 'switch').outcome, 'partial');
});
test('hide is never a skip and not final', () => {
  const r = o(2, 200, 'hide');
  assert.equal(r.outcome, 'played');
  assert.equal(r.final, false);
});
test('hide mid-song is partial', () => assert.equal(o(60, 200, 'hide').outcome, 'partial'));
test('hide past 90% is completed but not final', () => {
  const r = o(195, 200, 'hide');
  assert.equal(r.outcome, 'completed');
  assert.equal(r.final, false);
});
test('unknown duration defaults to 180s', () => {
  assert.equal(o(170, 0, 'switch').outcome, 'completed');
  assert.equal(o(10, 0, 'switch').outcome, 'skipped');
});
test('negative clamps to 0; huge capped at 3x duration', () => {
  assert.equal(o(-5, 100, 'hide').listened, 0);
  assert.equal(o(9999, 100, 'ended').listened, 300);
});
test('listened is rounded', () => assert.equal(o(10.6, 200, 'hide').listened, 11));
test('istDay rolls over at 18:30 UTC', () => {
  assert.equal(istDay(new Date('2026-11-03T18:29:00Z')), '2026-11-03');
  assert.equal(istDay(new Date('2026-11-03T18:30:00Z')), '2026-11-04');
});
