import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EventDeduplicator,
  signature,
  verifyEventSignature,
  verifyGithubSignature,
} from './security.mjs';

test('verifies timestamped internal events and rejects stale requests', () => {
  const secret = 'event-secret-that-is-at-least-32-characters';
  const body = '{"eventId":"release:1","type":"song.published"}';
  const now = 1_800_000_000_000;
  const timestamp = String(Math.floor(now / 1000));
  const digest = `sha256=${signature(secret, `${timestamp}.${body}`)}`;

  assert.equal(verifyEventSignature(secret, timestamp, body, digest, now), true);
  assert.equal(verifyEventSignature(secret, timestamp, body, digest, now + 301_000), false);
  assert.equal(verifyEventSignature(secret, timestamp, `${body} `, digest, now), false);
});

test('verifies GitHub raw-body signatures and rejects malformed digests', () => {
  const secret = 'github-secret';
  const body = Buffer.from('{"action":"published"}');
  const digest = `sha256=${signature(secret, body)}`;

  assert.equal(verifyGithubSignature(secret, body, digest), true);
  assert.equal(verifyGithubSignature(secret, Buffer.from(`${body} `), digest), false);
  assert.equal(verifyGithubSignature(secret, body, 'sha256=invalid'), false);
});

test('deduplicates concurrent and completed deliveries while allowing retries after failure', () => {
  let now = 100;
  const deduplicator = new EventDeduplicator({ ttlMs: 50, maxEntries: 2, now: () => now });

  assert.equal(deduplicator.begin('delivery'), true);
  assert.equal(deduplicator.begin('delivery'), false);
  deduplicator.commit('delivery');
  assert.equal(deduplicator.begin('delivery'), false);
  now = 151;
  assert.equal(deduplicator.begin('delivery'), true);
  deduplicator.release('delivery');
  assert.equal(deduplicator.begin('delivery'), true);
});
