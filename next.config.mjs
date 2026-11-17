import createNextIntlPlugin from 'next-intl/plugin';
const safeOrigin = (v) => {
  try {
    return v ? new URL(v).origin : '';
  } catch {
    return '';
  }
};

/** Clerk's frontend API host is encoded in the publishable key (pk_live_<base64 of "host$">). */
const clerkHost = (key = '') => {
  try {
    const host = Buffer.from(key.split('_')[2] ?? '', 'base64')
      .toString('utf8')
      .replace(/\$$/, '');
    return /^[a-z0-9.-]+$/i.test(host) ? host : '';
  } catch {
    return '';
  }
};

/** Sentry DSN -> the ingest origin (for connect-src) and its CSP report endpoint. Null when unset or invalid. */
const sentryParts = (dsn = '') => {
  try {
    const u = new URL(dsn);
    const project = u.pathname.replace(/^\/+|\/+$/g, '');
    if (!u.username || !project) return null;
    return { origin: u.origin, reportUri: `${u.origin}/api/${project}/security/?sentry_key=${u.username}` };
  } catch {
    return null;
  }
};

/** Content-Security-Policy for the app. Pure, so it can be tested. */
export function buildCsp(env = process.env, { dev = false } = {}) {
  const supabase = safeOrigin(env.NEXT_PUBLIC_SUPABASE_URL);
  const supabaseWs = supabase.replace(/^https:/, 'wss:');
  // B2_ENDPOINT is a bare host (e.g. s3.us-west-004.backblazeb2.com); signed URLs are path-style on that host.
  const b2 = safeOrigin(`https://${(env.B2_ENDPOINT ?? '').replace(/^https?:\/\//, '')}`);
  const cdn = safeOrigin(env.CDN_ORIGIN);
  const clerk = clerkHost(env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
  const clerkOrigins = [
    'https://*.clerk.accounts.dev',
    'https://*.clerk.com',
    clerk ? `https://${clerk}` : '',
  ];
  const sentry = sentryParts(env.NEXT_PUBLIC_SENTRY_DSN);
  const media = [supabase, b2, cdn];
  const list = (...parts) => parts.flat().filter(Boolean).join(' ');

  const directives = {
    'default-src': ["'self'"],
    // Next.js injects inline bootstrap scripts; tighten with nonces after launch.
    'script-src': [
      "'self'",
      "'unsafe-inline'",
      dev ? "'unsafe-eval'" : '',
      ...clerkOrigins,
      'https://challenges.cloudflare.com',
    ],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'blob:', 'data:', 'https://img.clerk.com', ...media],
    'media-src': ["'self'", 'blob:', ...media],
    'font-src': ["'self'", 'data:'],
    'connect-src': [
      "'self'",
      ...clerkOrigins,
      'https://clerk-telemetry.com',
      supabase,
      supabaseWs,
      ...media,
      sentry?.origin ?? '',
    ],
    'frame-src': ["'self'", 'https://challenges.cloudflare.com', ...clerkOrigins],
    'worker-src': ["'self'", 'blob:'],
    'manifest-src': ["'self'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'self'"],
    ...(sentry ? { 'report-uri': [sentry.reportUri] } : {}),
  };
  return Object.entries(directives)
    .map(([k, v]) => `${k} ${list(v)}`)
    .join('; ');
}

// Staging and Vercel previews must never be indexed.
const indexable =
  process.env.APP_ENV !== 'staging' && (process.env.VERCEL_ENV ?? 'production') === 'production';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig = {
  // Inlined at build time so the browser bundle knows the release (commit) and environment for error reports.
  env: {
    NEXT_PUBLIC_RELEASE: process.env.VERCEL_GIT_COMMIT_SHA ?? '',
    NEXT_PUBLIC_APP_ENV: process.env.APP_ENV || process.env.VERCEL_ENV || '',
  },
  serverExternalPackages: ['ffmpeg-static', 'music-metadata'],
  outputFileTracingIncludes: {
    '/api/upload/complete': ['./node_modules/ffmpeg-static/ffmpeg'],
    '/api/playlists/[id]/cover': ['./node_modules/ffmpeg-static/ffmpeg'],
  },
  async headers() {
    // Report-Only for the first week after launch; set CSP_ENFORCE=1 to enforce (no code change needed).
    const cspHeader =
      process.env.CSP_ENFORCE === '1' ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only';
    return [
      // Unhashed static files change rarely: let browsers and the CDN keep them for a week instead of revalidating every visit.
      {
        source: '/:dir(illustrations|icons|brand|og|audio)/:file*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }],
      },
      // Hardening: no framing by other sites, no MIME sniffing, popups (Google sign-in) keep working, HTTPS only, minimal browser features.
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          ...(indexable ? [] : [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]),
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
          { key: cspHeader, value: buildCsp(process.env, { dev: process.env.NODE_ENV !== 'production' }) },
        ],
      },
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
    ];
  },
};
// Source-map upload only runs when a Sentry auth token is present (Vercel env); local and CI builds are untouched.
let config = withNextIntl(nextConfig);
if (process.env.SENTRY_AUTH_TOKEN) {
  const { withSentryConfig } = await import('@sentry/nextjs');
  config = withSentryConfig(config, {
    org: process.env.SENTRY_ORG,
    project: process.env.SENTRY_PROJECT,
    authToken: process.env.SENTRY_AUTH_TOKEN,
    silent: !process.env.CI,
    telemetry: false,
    widenClientFileUpload: true,
  });
}
export default config;
