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
  B2_ENDPOINT: 's3.us-west-004.backblazeb2.com',
  CDN_ORIGIN: 'https://cdn.listengeet.com',
  // base64("clerk.listengeet.com$")
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_live_' + Buffer.from('clerk.listengeet.com$').toString('base64'),
};

test('CSP allows exactly the origins the app needs', async () => {
  const { buildCsp } = await load();
  const csp = buildCsp(env);
  assert.match(csp, /connect-src[^;]*https:\/\/abc\.supabase\.co[^;]*wss:\/\/abc\.supabase\.co/);
  assert.match(csp, /media-src[^;]*https:\/\/cdn\.listengeet\.com/);
  assert.match(csp, /media-src[^;]*https:\/\/s3\.us-west-004\.backblazeb2\.com/);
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

test('CSP lets the browser reach Sentry and reports violations there, only when a DSN is set', async () => {
  const { buildCsp } = await load();
  const withDsn = buildCsp({ ...env, NEXT_PUBLIC_SENTRY_DSN: 'https://pubkey@o123.ingest.us.sentry.io/456' });
  assert.match(withDsn, /connect-src[^;]*https:\/\/o123\.ingest\.us\.sentry\.io/);
  assert.match(
    withDsn,
    /report-uri https:\/\/o123\.ingest\.us\.sentry\.io\/api\/456\/security\/\?sentry_key=pubkey/,
  );
  const without = buildCsp(env);
  assert.doesNotMatch(without, /report-uri/);
  assert.doesNotMatch(without, /sentry/);
  assert.doesNotMatch(buildCsp({ ...env, NEXT_PUBLIC_SENTRY_DSN: 'not a dsn' }), /report-uri/);
});

test('staging and previews are marked noindex; production is not', async () => {
  const keys = ['APP_ENV', 'VERCEL_ENV'] as const;
  const prev = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  const noindex = async (e: Record<string, string>) => {
    for (const k of keys) delete process.env[k];
    Object.assign(process.env, e);
    const mod = (await import(`${configPath}?${Math.random()}`)) as Awaited<ReturnType<typeof load>>;
    const rules = await mod.default.headers();
    return rules.some((r) => r.headers.some((h) => h.key === 'X-Robots-Tag'));
  };
  try {
    assert.equal(await noindex({}), false);
    assert.equal(await noindex({ VERCEL_ENV: 'production' }), false);
    assert.equal(await noindex({ VERCEL_ENV: 'preview' }), true);
    assert.equal(await noindex({ APP_ENV: 'staging', VERCEL_ENV: 'production' }), true);
  } finally {
    for (const k of keys) {
      if (prev[k] === undefined) delete process.env[k];
      else process.env[k] = prev[k];
    }
  }
});
