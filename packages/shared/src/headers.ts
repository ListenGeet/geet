import { ADMIN_ROBOTS_TAG } from './urls';

export interface HeaderPair {
  key: string;
  value: string;
}

interface WebOptions {
  /** Next.js dev server needs eval for hot reload. Never true in a production build. */
  dev?: boolean;
  /** Extra https origins, such as the API origin. */
  extraConnect?: string[];
}

const clerk = ['https://*.clerk.accounts.dev', 'https://clerk.listengeet.com'];

const serialize = (directives: Record<string, string[]>) =>
  Object.entries(directives)
    .map(([k, v]) => `${k} ${v.join(' ')}`)
    .join('; ');

/**
 * Content-Security-Policy for the web app: self, Clerk, Supabase (https and wss),
 * storage hosts (B2, Supabase Storage, optional cdn.), Google Analytics, no Google fonts (self-hosted).
 * Inline scripts are allowed because Next.js emits inline bootstrap scripts; a nonce would force
 * every page to render per request. Moving to nonces is a possible later hardening step.
 */
export function webCsp({ dev = false, extraConnect = [] }: WebOptions = {}): string {
  const supabase = ['https://*.supabase.co', 'wss://*.supabase.co'];
  const storage = [
    'https://*.backblazeb2.com',
    'https://cdn.listengeet.com',
    'https://media.listengeet.com',
  ];
  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': [
      "'self'",
      "'unsafe-inline'",
      ...(dev ? ["'unsafe-eval'"] : []),
      ...clerk,
      'https://cdn.protect.clerk.com',
      'https://challenges.cloudflare.com',
      'https://www.googletagmanager.com',
    ],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': [
      "'self'",
      'data:',
      'blob:',
      'https://img.clerk.com',
      ...storage,
      ...supabase.slice(0, 1),
      'https://*.google-analytics.com',
    ],
    'font-src': ["'self'"],
    'media-src': ["'self'", 'blob:', ...storage, ...supabase.slice(0, 1)],
    'connect-src': [
      "'self'",
      ...clerk,
      'https://*.client.protect.clerk.com:*',
      ...supabase,
      ...storage,
      ...extraConnect,
      'https://*.google-analytics.com',
      'https://analytics.google.com',
      'https://*.analytics.google.com',
    ],
    'frame-src': ['https://challenges.cloudflare.com', ...clerk],
    'worker-src': ["'self'", 'blob:'],
    'manifest-src': ["'self'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
  };
  return serialize(directives);
}

interface AdminOptions {
  dev?: boolean;
  apiOrigin?: string;
  mediaOrigin?: string;
}

/**
 * Content-Security-Policy for the admin app: Clerk, the API and media hosts, and storage.
 * Storage hosts are needed because promo and artist images are PUT straight to a signed URL,
 * and full-song preview streams from one. No analytics or tag hosts.
 */
export function adminCsp({
  dev = false,
  apiOrigin = 'https://api.listengeet.com',
  mediaOrigin = 'https://media.listengeet.com',
}: AdminOptions = {}): string {
  const storage = ['https://*.backblazeb2.com', 'https://*.supabase.co'];
  return serialize({
    'default-src': ["'self'"],
    'script-src': [
      "'self'",
      "'unsafe-inline'",
      ...(dev ? ["'unsafe-eval'"] : []),
      ...clerk,
      'https://cdn.protect.clerk.com',
      'https://challenges.cloudflare.com',
    ],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': [
      "'self'",
      'data:',
      'blob:',
      'https://img.clerk.com',
      'https://cdn.listengeet.com',
      mediaOrigin,
      ...storage,
    ],
    'font-src': ["'self'"],
    'media-src': ["'self'", 'blob:', mediaOrigin, ...storage],
    'connect-src': [
      "'self'",
      apiOrigin,
      mediaOrigin,
      ...clerk,
      'https://*.client.protect.clerk.com:*',
      ...storage,
    ],
    'frame-src': ['https://challenges.cloudflare.com', ...clerk],
    'worker-src': ["'self'", 'blob:'],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
  });
}

export function adminSecurityHeaders(options: AdminOptions = {}): HeaderPair[] {
  return [
    { key: 'Content-Security-Policy', value: adminCsp(options) },
    { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'no-referrer' },
    {
      key: 'Permissions-Policy',
      value:
        'accelerometer=(), camera=(), display-capture=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()',
    },
    { key: 'X-Robots-Tag', value: ADMIN_ROBOTS_TAG },
  ];
}

/** The API serves JSON only, so nothing may load or embed from it. */
export const apiCsp = "default-src 'none'; frame-ancestors 'none'";

const common: HeaderPair[] = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

export function webSecurityHeaders(options: WebOptions = {}): HeaderPair[] {
  return [{ key: 'Content-Security-Policy', value: webCsp(options) }, ...common];
}

export function apiSecurityHeaders(): HeaderPair[] {
  return [{ key: 'Content-Security-Policy', value: apiCsp }, ...common];
}
