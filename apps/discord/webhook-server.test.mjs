import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { signature } from './security.mjs';
import { PersistentDeliveryQueue } from './delivery-queue.mjs';
import { createWebhookServer } from './webhook-server.mjs';

test('persists signed events before acknowledging and deduplicates them after restart', async (t) => {
  const secret = 'event-secret-that-is-at-least-32-characters';
  const previousSecret = process.env.DISCORD_EVENT_SECRET;
  const previousWebhook = process.env.DISCORD_WEBHOOK_ANNOUNCEMENTS;
  const previousFetch = globalThis.fetch;
  const directory = await mkdtemp(join(tmpdir(), 'geet-discord-webhook-'));
  const statePath = join(directory, 'deliveries.json');
  const config = {
    channels: { announcements: '123' },
    webhooks: { announcements: { id: '123456789012345678' } },
  };
  process.env.DISCORD_EVENT_SECRET = secret;
  process.env.DISCORD_WEBHOOK_ANNOUNCEMENTS =
    'https://discord.com/api/webhooks/123456789012345678/webhook-token';
  let outbound = 0;
  globalThis.fetch = async (input) => {
    if (String(input).startsWith('https://discord.com/')) {
      outbound += 1;
      return new Response('{}', { status: 200 });
    }
    return previousFetch(input);
  };

  const queue = new PersistentDeliveryQueue({
    filePath: statePath,
    deliver: (entry) => import('./messages.mjs').then(({ sendToChannel }) =>
      sendToChannel(config, entry.channel, entry.payload)),
  });
  await queue.open();
  const health = { gatewayReady: true, gatewayState: 'connected' };
  const server = createWebhookServer(config, health, queue);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  t.after(async () => {
    globalThis.fetch = previousFetch;
    if (previousSecret === undefined) delete process.env.DISCORD_EVENT_SECRET;
    else process.env.DISCORD_EVENT_SECRET = previousSecret;
    if (previousWebhook === undefined) delete process.env.DISCORD_WEBHOOK_ANNOUNCEMENTS;
    else process.env.DISCORD_WEBHOOK_ANNOUNCEMENTS = previousWebhook;
    await new Promise((resolve) => server.close(resolve));
    await queue.close();
    await rm(directory, { recursive: true, force: true });
  });

  const address = server.address();
  assert.notEqual(address, null);
  const endpoint = `http://127.0.0.1:${address.port}/events`;
  const event = {
    eventId: 'announcement:test:1',
    type: 'announcement',
    title: 'Community update',
    message: 'A new update.',
  };
  const body = JSON.stringify(event);
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const requestOptions = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Geet-Timestamp': timestamp,
      'X-Geet-Signature': `sha256=${signature(secret, `${timestamp}.${body}`)}`,
    },
    body,
  };

  const first = await previousFetch(endpoint, requestOptions);
  const duplicate = await previousFetch(endpoint, requestOptions);
  assert.equal(first.status, 202);
  assert.deepEqual(await duplicate.json(), { accepted: true, duplicate: true });
  assert.equal(outbound, 0);
  assert.equal(queue.health.pending, 1);
  assert.equal((await queue.processNext()), true);
  assert.equal(outbound, 1);

  const unsigned = await previousFetch(endpoint, {
    ...requestOptions,
    headers: { 'Content-Type': 'application/json' },
  });
  assert.equal(unsigned.status, 401);

  const restartQueue = new PersistentDeliveryQueue({
    filePath: statePath,
    deliver: async () => {},
  });
  await queue.close();
  await restartQueue.open();
  assert.deepEqual(
    await restartQueue.enqueue({
      eventId: event.eventId,
      eventType: event.type,
      channel: 'announcements',
      payload: {},
    }),
    { duplicate: true },
  );
  await restartQueue.close();
  assert.equal(outbound, 1);
});
