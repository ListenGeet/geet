import { test } from 'node:test';
import assert from 'node:assert/strict';
import { envProblems } from '../src/server/env';

const ok = {
  NEXT_PUBLIC_APP_URL: 'https://listengeet.com',
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_live_x',
  CLERK_SECRET_KEY: 'sk_live_x',
  NEXT_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon',
  SUPABASE_SERVICE_ROLE_KEY: 'service',
  CRON_SECRET: 'a-long-enough-secret',
  ADMIN_EMAILS: 'a@example.com,b@example.com',
};

test('a complete environment passes', () => assert.deepEqual(envProblems(ok), []));

test('missing and malformed values are all reported at once', () => {
  const p = envProblems({ ...ok, CLERK_SECRET_KEY: '', CRON_SECRET: 'short', NEXT_PUBLIC_APP_URL: 'nope' });
  assert.equal(p.length, 3);
  assert.ok(p.some((x) => x.startsWith('CLERK_SECRET_KEY')));
  assert.ok(p.some((x) => x.startsWith('CRON_SECRET')));
  assert.ok(p.some((x) => x.startsWith('NEXT_PUBLIC_APP_URL')));
});

test('b2 storage requires its credentials', () => {
  assert.equal(envProblems({ ...ok, STORAGE_PROVIDER: 'b2' }).length, 4);
  assert.deepEqual(
    envProblems({
      ...ok,
      STORAGE_PROVIDER: 'b2',
      B2_KEY_ID: 'k',
      B2_APPLICATION_KEY: 'a',
      B2_BUCKET: 'b',
      B2_ENDPOINT: 'https://s3.example.com',
    }),
    [],
  );
});

test('an unknown storage provider is rejected', () => {
  assert.equal(envProblems({ ...ok, STORAGE_PROVIDER: 's3' }).length, 1);
});
