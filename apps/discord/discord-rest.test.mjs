import test from 'node:test';
import assert from 'node:assert/strict';
import { discordRequest } from './discord-rest.mjs';

test('retries Discord requests after the rate-limit delay', async (t) => {
  const previousToken = process.env.DISCORD_BOT_TOKEN;
  const previousFetch = globalThis.fetch;
  process.env.DISCORD_BOT_TOKEN = 'test-token';
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    if (calls === 1)
      return new Response(JSON.stringify({ retry_after: 0.01 }), {
        status: 429,
        headers: { 'retry-after': '0.01' },
      });
    return new Response('{"id":"channel-id"}', { status: 200 });
  };
  t.after(() => {
    globalThis.fetch = previousFetch;
    if (previousToken === undefined) delete process.env.DISCORD_BOT_TOKEN;
    else process.env.DISCORD_BOT_TOKEN = previousToken;
  });

  const result = await discordRequest('/channels/123', {
    method: 'PATCH',
    body: { name: 'rules' },
    label: 'channel #rules',
  });

  assert.deepEqual(result, { id: 'channel-id' });
  assert.equal(calls, 2);
});
