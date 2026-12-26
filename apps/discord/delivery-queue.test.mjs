import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PersistentDeliveryQueue, retryDelayMs } from './delivery-queue.mjs';

test('persists pending work, retries with exponential backoff, and deduplicates across restarts', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'geet-discord-queue-'));
  const filePath = join(directory, 'deliveries.json');
  t.after(() => rm(directory, { recursive: true, force: true }));
  let now = 10_000;
  let attempts = 0;
  const first = new PersistentDeliveryQueue({
    filePath,
    now: () => now,
    deliver: async () => {
      attempts += 1;
      throw new Error('transient Discord failure');
    },
  });
  await first.open();
  await first.enqueue({
    eventId: 'track:123:published',
    eventType: 'song.published',
    channel: 'newReleases',
    payload: { content: 'release' },
  });
  const originalError = console.error;
  console.error = () => {};
  try {
    assert.equal(await first.processNext(), true);
  } finally {
    console.error = originalError;
  }
  assert.equal(first.health.pending, 1);
  assert.equal(first.health.lastFailureAt, now);
  assert.equal(await first.processNext(), false);
  await first.close();

  now += 1000;
  const delivered = [];
  const second = new PersistentDeliveryQueue({
    filePath,
    now: () => now,
    deliver: async (entry) => delivered.push(entry.eventId),
  });
  await second.open();
  assert.equal(await second.processNext(), true);
  assert.deepEqual(delivered, ['track:123:published']);
  assert.equal(second.health.pending, 0);
  await second.close();

  const third = new PersistentDeliveryQueue({
    filePath,
    now: () => now,
    deliver: async () => {},
  });
  await third.open();
  assert.deepEqual(
    await third.enqueue({
      eventId: 'track:123:published',
      eventType: 'song.published',
      channel: 'newReleases',
      payload: {},
    }),
    { duplicate: true },
  );
  await third.close();

  assert.equal(retryDelayMs(1), 1000);
  assert.equal(retryDelayMs(2), 2000);
  assert.equal(retryDelayMs(3), 4000);
  assert.equal(retryDelayMs(99), 15 * 60 * 1000);
  assert.equal(attempts, 1);
});

test('persists moderation escalation state without storing raw user identifiers', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'geet-discord-moderation-'));
  const filePath = join(directory, 'deliveries.json');
  t.after(() => rm(directory, { recursive: true, force: true }));
  let now = 20_000;
  const queue = new PersistentDeliveryQueue({
    filePath,
    now: () => now,
    deliver: async () => {},
  });
  await queue.open();

  assert.deepEqual(await queue.recordViolation('a'.repeat(64), 'b'.repeat(64), 60_000), {
    duplicate: false,
    count: 1,
  });
  assert.deepEqual(await queue.recordViolation('a'.repeat(64), 'b'.repeat(64), 60_000), {
    duplicate: true,
    count: 1,
  });
  assert.deepEqual(await queue.recordViolation('a'.repeat(64), 'c'.repeat(64), 60_000), {
    duplicate: false,
    count: 2,
  });
  now += 60_001;
  assert.deepEqual(await queue.recordViolation('a'.repeat(64), 'd'.repeat(64), 60_000), {
    duplicate: false,
    count: 1,
  });
  const persisted = await readFile(filePath, 'utf8');
  assert.match(persisted, new RegExp('a'.repeat(64), 'u'));
  assert.doesNotMatch(persisted, /\b\d{17,20}\b/u);
  await queue.close();
});

test('prevents two processes from opening the same persistent queue', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'geet-discord-lock-'));
  const filePath = join(directory, 'deliveries.json');
  t.after(() => rm(directory, { recursive: true, force: true }));
  const first = new PersistentDeliveryQueue({ filePath, deliver: async () => {} });
  const second = new PersistentDeliveryQueue({ filePath, deliver: async () => {} });
  await first.open();
  await assert.rejects(second.open(), /already locked/u);
  await first.close();
  await second.open();
  await second.close();
});
