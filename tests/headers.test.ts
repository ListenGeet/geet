import { test } from 'node:test';
import assert from 'node:assert/strict';

// Path held in a variable so TypeScript does not try to type-check the .mjs config.
const configPath = '../next.config.mjs';
const load = async () =>
  (await import(configPath)) as {
    default: { headers: () => Promise<{ source: string; headers: { key: string; value: string }[] }[]> };
    buildCsp: (env: Record<string, string | undefined>, o?: { dev?: boolean }) => string;
  };

const env = {
  NEXT_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co',
  B2_ENDPOINT: 'https://s3.us-west-004.backblazeb2.com',
  CDN_ORIGIN: 'https://cdn.listengeet.com',
  // base64("clerk.listengeet.com$")
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_live_' + Buffer.from('clerk.listengeet.com$').toString('base64'),
};

test('CSP allows exactly the origins the app needs', async () => {
  const { buildCsp } = await load();
  const csp = buildCsp(env);
  assert.match(csp, /connect-src[^;]*https:\/\/abc\.supabase\.co[^;]*wss:\/\/abc\.supabase\.co/);
  assert.match(csp, /media-src[^;]*https:\/\/cdn\.listengeet\.com/);
  assert.match(csp, /media-src[^;]*https:\/\/\*\.s3\.us-west-004\.backblazeb2\.com/);
  assert.match(csp, /script-src[^;]*https:\/\/clerk\.listengeet\.com/);
  assert.match(csp, /img-src[^;]*blob: data:/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /frame-ancestors 'self'/);
});

test('unsafe-eval only in dev', async () => {
  const { buildCsp } = await load();
  assert.ok(!buildCsp(env).includes("'unsafe-eval'"));
  assert.ok(buildCsp(env, { dev: true }).includes("'unsafe-eval'"));
});

test('security headers are present and CSP is report-only until CSP_ENFORCE=1', async () => {
  delete process.env.CSP_ENFORCE;
  const { default: cfg } = await load();
  const all = (await cfg.headers()).find((r) => r.source === '/:path*')!.headers;
  const keys = all.map((h) => h.key);
  for (const k of ['Strict-Transport-Security', 'Referrer-Policy', 'Permissions-Policy', 'X-Frame-Options']) {
    assert.ok(keys.includes(k), k);
  }
  assert.ok(keys.includes('Content-Security-Policy-Report-Only'));
  assert.ok(!keys.includes('Content-Security-Policy'));
  process.env.CSP_ENFORCE = '1';
  const enforced = (await cfg.headers()).find((r) => r.source === '/:path*')!.headers.map((h) => h.key);
  assert.ok(enforced.includes('Content-Security-Policy'));
  delete process.env.CSP_ENFORCE;
});
