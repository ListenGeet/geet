import { describe, expect, it } from 'vitest';
import { apiEnv, assertEnv, corsHeaders, parseOrigins, validateEnv, webEnv } from './server';

const fullApiEnv = {
  NEXT_PUBLIC_APP_URL: 'https://a.example.com',
  NEXT_PUBLIC_MEDIA_URL: 'https://media.listengeet.com',
  MEDIA_SIGNING_SECRET: 'media-signing-secret-for-tests-0123456789',
  CORS_ORIGINS: 'https://a.example.com, http://localhost:3000',
  CLERK_SECRET_KEY: 'sk_test_0123456789',
  CLERK_WEBHOOK_SECRET: 'whsec_0123456789abcdef',
  CRON_SECRET: 'cron-secret-for-tests-0123456789',
  NEXT_PUBLIC_SUPABASE_URL: 'https://x.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'service-role-0123',
  RESEND_API_KEY: 're_0123456789',
  RESEND_WEBHOOK_SECRET: 'whsec_resend_0123456789',
  UNSUBSCRIBE_SECRET: 'unsubscribe-secret-0123456789',
  EMAIL_FROM_SECURITY: 'Geet Security <security@a.example.com>',
  EMAIL_FROM_HELLO: 'Geet <hello@a.example.com>',
  EMAIL_FROM_MARKETING: 'Geet News <marketing@a.example.com>',
  EMAIL_FROM_COPYRIGHT: 'Geet Copyright <copyright@a.example.com>',
  EMAIL_FROM_ALERTS: 'Geet Alerts <alerts@a.example.com>',
  EMAIL_REPLY_TO_SUPPORT: 'support@a.example.com',
  ADMIN_EMAILS: 'me@a.example.com',
  AI_API_KEY: 'nvidia-dummy-key',
  AI_MODEL: 'nvidia/example-model',
  AI_MODEL_FALLBACK: 'example/fallback-model',
  MARKETING_POSTAL_ADDRESS: 'Example business address, India',
  WIKIMEDIA_CONTACT: 'wikimedia@example.com',
};

describe('validateEnv', () => {
  it('reports missing variables by name only', () => {
    const problems = validateEnv(apiEnv, {});
    expect(problems).toContain('NEXT_PUBLIC_APP_URL is missing');
    expect(problems).toContain('CORS_ORIGINS is missing');
    expect(problems).toContain('CLERK_WEBHOOK_SECRET is missing');
    expect(problems).toContain('SUPABASE_SERVICE_ROLE_KEY is missing');
    expect(problems).toContain('WIKIMEDIA_CONTACT is missing');
  });
  it('accepts valid values', () => {
    expect(validateEnv(apiEnv, fullApiEnv)).toEqual([]);
  });
  it('does not echo a bad value', () => {
    const problems = validateEnv(apiEnv, {
      ...fullApiEnv,
      NEXT_PUBLIC_APP_URL: 'nope',
      EMAIL_FROM_HELLO: 'hello@a.example.com',
    });
    expect(problems).toEqual([
      'NEXT_PUBLIC_APP_URL must be a URL',
      'EMAIL_FROM_HELLO must look like Name <address@domain>',
    ]);
  });
  it('requires the browser Supabase credentials used for realtime', () => {
    expect(validateEnv(webEnv, {}).filter((issue) => issue.includes('SUPABASE'))).toEqual([
      'NEXT_PUBLIC_SUPABASE_URL is missing',
      'NEXT_PUBLIC_SUPABASE_ANON_KEY is missing',
    ]);
    expect(
      validateEnv(webEnv, {
        NEXT_PUBLIC_APP_URL: 'https://a.example.com',
        NEXT_PUBLIC_API_URL: 'https://api.example.com',
        NEXT_PUBLIC_MEDIA_URL: 'https://media.listengeet.com',
        NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_test_example',
        NEXT_PUBLIC_SUPABASE_URL: 'https://x.supabase.co',
        NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-example-key',
      }),
    ).toEqual([]);
  });
});

describe('assertEnv', () => {
  it('throws when REQUIRE_ENV=1', () => {
    expect(() => assertEnv('api', apiEnv, { REQUIRE_ENV: '1' })).toThrow(/CORS_ORIGINS is missing/);
  });
  it('returns false without throwing otherwise', () => {
    expect(assertEnv('api', apiEnv, {})).toBe(false);
  });
});

describe('cors', () => {
  const allowed = parseOrigins('https://listengeet.com, http://localhost:3000/');
  it('trims and strips trailing slashes', () => {
    expect(allowed).toEqual(['https://listengeet.com', 'http://localhost:3000']);
  });
  it('allows a listed origin', () => {
    const headers = corsHeaders('http://localhost:3000', allowed);
    expect(headers?.['Access-Control-Allow-Origin']).toBe('http://localhost:3000');
    expect(headers?.['Access-Control-Expose-Headers']).toBe('Retry-After');
  });
  it('blocks an unlisted or missing origin', () => {
    expect(corsHeaders('https://evil.example.com', allowed)).toBeNull();
    expect(corsHeaders(null, allowed)).toBeNull();
  });
});

import { apiSecurityHeaders, webCsp, webSecurityHeaders } from './server';

describe('security headers', () => {
  const names = (h: { key: string }[]) => h.map((x) => x.key);
  const required = [
    'Content-Security-Policy',
    'Strict-Transport-Security',
    'X-Content-Type-Options',
    'Referrer-Policy',
    'Permissions-Policy',
  ];
  it('web sets every required security header', () => {
    expect(names(webSecurityHeaders())).toEqual(required);
  });
  it('api sets every required security header', () => {
    expect(names(apiSecurityHeaders())).toEqual(required);
  });
  it('web CSP forbids framing, Google fonts and eval in production', () => {
    const csp = webCsp();
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain('fonts.googleapis.com');
    expect(csp).not.toContain('unsafe-eval');
    expect(csp).toContain('wss://*.supabase.co');
    const directives = Object.fromEntries(
      csp.split('; ').map((directive) => {
        const [name, ...sources] = directive.split(' ');
        return [name, sources];
      }),
    );
    expect(directives['img-src']).toContain('https://media.listengeet.com');
    expect(directives['media-src']).toContain('https://media.listengeet.com');
    expect(directives['connect-src']).toContain('https://media.listengeet.com');
  });
  it('web CSP allows eval only in dev', () => {
    expect(webCsp({ dev: true })).toContain("'unsafe-eval'");
  });
  it('web CSP allows the Google Analytics tag and collection endpoints', () => {
    const directives = Object.fromEntries(
      webCsp()
        .split('; ')
        .map((directive) => {
          const [name, ...sources] = directive.split(' ');
          return [name, sources];
        }),
    );
    expect(directives['script-src']).toContain('https://www.googletagmanager.com');
    expect(directives['img-src']).toContain('https://*.google-analytics.com');
    expect(directives['connect-src']).toContain('https://*.google-analytics.com');
    expect(directives['connect-src']).toContain('https://analytics.google.com');
    expect(directives['connect-src']).toContain('https://*.analytics.google.com');
  });
  it('permissions policy disables camera, microphone, geolocation', () => {
    const p = apiSecurityHeaders().find((h) => h.key === 'Permissions-Policy')?.value;
    expect(p).toBe('camera=(), microphone=(), geolocation=()');
  });
});
