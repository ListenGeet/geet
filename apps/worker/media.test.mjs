import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import test from 'node:test';
import media, { verifyMediaPass } from './media.mjs';

const secret = 'a-test-signing-secret-that-is-never-committed';
const sign = (expiresAt) =>
  `${expiresAt}.${createHmac('sha256', secret).update(`media.${expiresAt}`).digest('base64url')}`;
const trackId = '123e4567-e89b-42d3-a456-426614174000';

test('media pass verifies exact signature and expiry bounds', async () => {
  const now = 1_800_000_000;
  assert.equal(await verifyMediaPass(sign(now + 600), secret, now), true);
  assert.equal(await verifyMediaPass(sign(now), secret, now), false);
  assert.equal(await verifyMediaPass(sign(now + 1801), secret, now), false);
  assert.equal(await verifyMediaPass(`${sign(now + 600).slice(0, -1)}A`, secret, now), false);
});

test('full tracks require a pass while previews remain public and stream ranges', async () => {
  const calls = [];
  const env = {
    MEDIA_SIGNING_SECRET: secret,
    B2_KEY_ID: 'test-key',
    B2_APP_KEY: 'test-app-key',
    B2_BUCKET: 'test-bucket',
  };
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    if (String(url).includes('/b2_authorize_account')) {
      return new Response(
        JSON.stringify({
          authorizationToken: 'test-download-token',
          apiInfo: { storageApi: { downloadUrl: 'https://download.example.test' } },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    return new Response(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), {
      status: init?.headers?.Range || String(url).includes('/full.m4a') ? 206 : 200,
      headers: init?.headers?.Range
        ? {
            'Content-Range': 'bytes 2-6/12',
            'Content-Length': '5',
            'Content-Type': 'audio/mp4',
          }
        : { 'Content-Length': '12', 'Content-Type': 'audio/mp4' },
    });
  };
  const denied = await media.fetch(
    new Request(`https://media.listengeet.com/tracks/${trackId}/full.m4a`),
    env,
  );
  assert.equal(denied.status, 403);
  assert.equal(calls.length, 0);

  const preview = await media.fetch(
    new Request(`https://media.listengeet.com/tracks/${trackId}/preview.m4a`, {
      headers: { Range: 'bytes=2-6' },
    }),
    env,
  );
  assert.equal(preview.status, 206);
  assert.equal(preview.headers.get('content-range'), 'bytes 2-6/12');
  assert.equal(preview.headers.get('access-control-allow-origin'), '*');
  assert.match(calls.at(-1).url, new RegExp(`/test-bucket/tracks/${trackId}/preview\\.m4a`));

  const full = await media.fetch(
    new Request(
      `https://media.listengeet.com/tracks/${trackId}/full.m4a?t=${sign(Math.floor(Date.now() / 1000) + 600)}`,
    ),
    env,
  );
  assert.equal(full.status, 206);
});

test('only known media keys and GET/HEAD/OPTIONS are accepted', async () => {
  const env = { B2_KEY_ID: 'test-key', B2_APP_KEY: 'test-app-key', B2_BUCKET: 'test-bucket' };
  assert.equal(
    (await media.fetch(new Request('https://media.listengeet.com/tracks/not-a-uuid/full.m4a'), env))
      .status,
    404,
  );
  assert.equal(
    (
      await media.fetch(
        new Request(
          'https://media.listengeet.com/covers/123e4567-e89b-42d3-a456-426614174000.jpg',
          {
            method: 'POST',
          },
        ),
        env,
      )
    ).status,
    405,
  );
});
