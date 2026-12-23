/// <reference types="vite/client" />
/**
 * Contract tests that run against EVERY route file in src/app/api. They discover routes from the
 * file system, so a new route is covered the moment it is added, and a route that forgets its
 * auth guard fails here before it can ship.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const authenticate = vi.hoisted(() => vi.fn());
const rateLimitHit = vi.hoisted(() => vi.fn());
const loadOrCreateProfile = vi.hoisted(() => vi.fn());

vi.mock('@/lib/auth', async (original) => ({
  ...(await original<typeof import('@/lib/auth')>()),
  authenticate,
}));
vi.mock('@/lib/repo', async (original) => ({
  ...(await original<typeof import('@/lib/repo')>()),
  rateLimitHit,
}));
vi.mock('@/lib/me', async (original) => ({
  ...(await original<typeof import('@/lib/me')>()),
  loadOrCreateProfile,
}));
vi.mock('@/lib/social-repo', async (original) => ({
  ...(await original<typeof import('@/lib/social-repo')>()),
  recordSignInDevice: vi.fn().mockResolvedValue(undefined),
}));

type Handler = (request: Request, context?: unknown) => Promise<Response> | Response;
type RouteModule = Record<string, unknown>;

const loaders = import.meta.glob<RouteModule>('./app/api/**/route.ts');
const sources = import.meta.glob<string>('./app/api/**/route.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
type Guard = 'admin' | 'user' | 'secret' | 'webhook' | 'optional-auth' | 'public';

function classify(path: string, source: string): Guard {
  if (path.includes('/api/mcp')) return 'public';
  if (/admin:\s*true/.test(source)) return 'admin';
  if (/resolveBearerToken\(/.test(source)) return 'user';
  if (/withUser\(/.test(source)) return 'user';
  if (/secretMatches\(|cronDenied\(|cronAuthorized\(/.test(source)) return 'secret';
  if (/svix|Webhook\(/.test(source) || path.includes('/webhooks/')) return 'webhook';
  if (/authenticate\(/.test(source)) return 'optional-auth';
  return 'public';
}

const routes = Object.keys(loaders)
  .sort()
  .map((file) => {
    const route = file.replace('./app/api/', '/api/').replace(/\/route\.ts$/, '');
    const guard = classify(file, sources[file] ?? '');
    const url = `http://localhost:3001${route.replace(/\[([^\]]+)\]/g, (_m, name) =>
      name === 'action' ? 'claim' : '00000000-0000-4000-8000-000000000001',
    )}`;
    return { file, route, guard, url };
  });

const load = async (file: string) => (await loaders[file]?.()) as RouteModule;
const context = { params: Promise.resolve({}) };
const call = (url: string, method: string, headers: Record<string, string> = {}) =>
  new Request(url, { method, headers });

async function methodsOf(file: string): Promise<string[]> {
  const mod = await load(file);
  return METHODS.filter((method) => typeof mod[method] === 'function');
}

/**
 * Methods that sit behind the file's auth guard. A route may deliberately expose a public handler
 * (declared as a plain `export function GET`, e.g. the shareable track lookup) next to guarded
 * ones (`export const DELETE = withUser(...)`); only the guarded ones must reject signed-out calls.
 */
async function guardedMethodsOf(file: string): Promise<string[]> {
  const source = sources[file] ?? '';
  return (await methodsOf(file)).filter(
    (method) => !new RegExp(`export\\s+(async\\s+)?function\\s+${method}\\b`).test(source),
  );
}

beforeEach(() => {
  process.env.CORS_ORIGINS = 'https://listengeet.com,https://admin.listengeet.com';
  process.env.CRON_SECRET = 'c'.repeat(32);
  process.env.WORKER_SECRET = 'w'.repeat(32);
  authenticate.mockReset().mockResolvedValue(null);
  rateLimitHit.mockReset().mockResolvedValue(true);
  loadOrCreateProfile.mockReset().mockResolvedValue({ id: 'p1', role: 'user' });
});

describe('route discovery', () => {
  it('finds the API surface', () => {
    expect(routes.length).toBeGreaterThanOrEqual(60);
  });
  it('classifies every route', () => {
    const counts = new Map<Guard, number>();
    for (const route of routes) counts.set(route.guard, (counts.get(route.guard) ?? 0) + 1);
    expect(counts.get('user')).toBeGreaterThanOrEqual(40);
    expect(counts.get('admin')).toBeGreaterThanOrEqual(3);
    expect(counts.get('secret')).toBeGreaterThanOrEqual(5);
    expect(counts.get('webhook')).toBe(2);
  });
});

describe.each(routes)('$route', ({ file, guard, url }) => {
  it('exports at least one handler', async () => {
    expect((await methodsOf(file)).length).toBeGreaterThan(0);
  });

  it('exports OPTIONS so browsers can call it from the web and admin apps', async () => {
    const mod = await load(file);
    if (guard === 'secret' || guard === 'webhook') return; // server-to-server, never called by a browser
    expect(typeof mod.OPTIONS).toBe('function');
  });

  it('answers a preflight from an allowed origin with CORS headers', async () => {
    const mod = await load(file);
    if (typeof mod.OPTIONS !== 'function') return;
    const response = await (mod.OPTIONS as Handler)(
      call(url, 'OPTIONS', { origin: 'https://listengeet.com' }),
    );
    expect(response.status).toBe(204);
    expect(response.headers.get('access-control-allow-origin')).toBe('https://listengeet.com');
    expect(response.headers.get('vary')).toBe('Origin');
  });

  it('refuses a preflight from an unknown origin', async () => {
    const mod = await load(file);
    if (typeof mod.OPTIONS !== 'function') return;
    for (const origin of ['https://evil.example', 'http://listengeet.com', 'null']) {
      const response = await (mod.OPTIONS as Handler)(call(url, 'OPTIONS', { origin }));
      expect(response.status).toBe(403);
      expect(response.headers.get('access-control-allow-origin')).toBeNull();
    }
  });

  it('refuses a preflight with no origin at all', async () => {
    const mod = await load(file);
    if (typeof mod.OPTIONS !== 'function') return;
    expect((await (mod.OPTIONS as Handler)(call(url, 'OPTIONS'))).status).toBe(403);
  });

  if (guard === 'user' || guard === 'admin') {
    it('rejects every method when signed out with 401 and a plain error body', async () => {
      const mod = await load(file);
      for (const method of await guardedMethodsOf(file)) {
        const response = await (mod[method] as Handler)(call(url, method), context);
        expect(response.status, `${method} ${url}`).toBe(401);
        expect(response.headers.get('cache-control')).toBe('no-store');
        const body = await response.json();
        expect(body.error.code).toBe('unauthorized');
        expect(typeof body.error.message).toBe('string');
        expect(JSON.stringify(body)).not.toMatch(/stack|at .*\(.*:\d+:\d+\)/);
      }
      expect(rateLimitHit).not.toHaveBeenCalled();
    });

    it('does not run the handler or touch the profile when signed out', async () => {
      const mod = await load(file);
      for (const method of await guardedMethodsOf(file)) {
        await (mod[method] as Handler)(call(url, method), context);
      }
      expect(loadOrCreateProfile).not.toHaveBeenCalled();
    });

    it('adds CORS headers to the 401 for an allowed origin only', async () => {
      const mod = await load(file);
      const method = (await guardedMethodsOf(file))[0] ?? 'GET';
      const allowed = await (mod[method] as Handler)(
        call(url, method, { origin: 'https://listengeet.com' }),
        context,
      );
      expect(allowed.headers.get('access-control-allow-origin')).toBe('https://listengeet.com');
      const blocked = await (mod[method] as Handler)(
        call(url, method, { origin: 'https://evil.example' }),
        context,
      );
      expect(blocked.headers.get('access-control-allow-origin')).toBeNull();
    });

    it('answers 429 with Retry-After when a signed-in user is over the limit', async () => {
      authenticate.mockResolvedValue({ sub: 'user_1', sid: 'sess_1' });
      rateLimitHit.mockResolvedValue(false);
      const mod = await load(file);
      for (const method of await guardedMethodsOf(file)) {
        const response = await (mod[method] as Handler)(call(url, method), context);
        expect(response.status, `${method} ${url}`).toBe(429);
        expect(response.headers.get('retry-after')).toMatch(/^\d+$/);
        expect((await response.json()).error.code).toBe('rate_limited');
      }
      expect(loadOrCreateProfile).not.toHaveBeenCalled();
    });
  }

  if (guard === 'admin') {
    it('answers 403 when a signed-in user is not an admin', async () => {
      authenticate.mockResolvedValue({ sub: 'user_1', sid: 'sess_1' });
      loadOrCreateProfile.mockResolvedValue({ id: 'p1', role: 'user' });
      const mod = await load(file);
      for (const method of await guardedMethodsOf(file)) {
        const response = await (mod[method] as Handler)(call(url, method), context);
        expect(response.status, `${method} ${url}`).toBe(403);
        expect((await response.json()).error.code).toBe('forbidden');
      }
    });
  }

  if (guard === 'secret') {
    const bad: [string, Record<string, string>][] = [
      ['no Authorization header', {}],
      ['an empty bearer token', { authorization: 'Bearer ' }],
      ['the word undefined', { authorization: 'Bearer undefined' }],
      ['the wrong secret', { authorization: `Bearer ${'x'.repeat(32)}` }],
      ['a secret one character short', { authorization: `Bearer ${'c'.repeat(31)}` }],
      ['a secret one character long', { authorization: `Bearer ${'c'.repeat(33)}` }],
      ['basic auth with the secret', { authorization: `Basic ${'c'.repeat(32)}` }],
      ['the secret with no scheme', { authorization: 'c'.repeat(32) }],
      ['the secret in a query string only', {}],
    ];
    it.each(bad)('rejects %s with 401', async (_name, headers) => {
      const mod = await load(file);
      for (const method of await methodsOf(file)) {
        const response = await (mod[method] as Handler)(
          call(`${url}?secret=${'c'.repeat(32)}`, method, headers),
          context,
        );
        expect(response.status, `${method} ${url}`).toBe(401);
      }
    });

    it('rejects every request when the secret is not configured, even with a matching header', async () => {
      delete process.env.CRON_SECRET;
      delete process.env.WORKER_SECRET;
      const mod = await load(file);
      for (const method of await methodsOf(file)) {
        for (const value of [
          'Bearer undefined',
          'Bearer ',
          'Bearer null',
          `Bearer ${'a'.repeat(32)}`,
        ]) {
          const response = await (mod[method] as Handler)(
            call(url, method, { authorization: value }),
            context,
          );
          expect(response.status).toBe(401);
        }
      }
    });
  }

  if (guard === 'webhook') {
    it('rejects an unsigned request without doing any work', async () => {
      process.env.CLERK_WEBHOOK_SECRET = 'w'.repeat(32);
      process.env.RESEND_WEBHOOK_SECRET = 'r'.repeat(32);
      const mod = await load(file);
      const response = await (mod.POST as Handler)(
        new Request(url, {
          method: 'POST',
          body: JSON.stringify({ type: 'user.created', data: {} }),
        }),
        context,
      );
      expect([400, 401]).toContain(response.status);
    });

    it('rejects a request with a forged signature', async () => {
      process.env.CLERK_WEBHOOK_SECRET = 'w'.repeat(32);
      process.env.RESEND_WEBHOOK_SECRET = 'r'.repeat(32);
      const mod = await load(file);
      const response = await (mod.POST as Handler)(
        new Request(url, {
          method: 'POST',
          headers: {
            'svix-id': 'msg_1',
            'svix-timestamp': String(Math.floor(Date.now() / 1000)),
            'svix-signature': 'v1,Zm9yZ2Vk',
          },
          body: JSON.stringify({ type: 'user.deleted', data: { id: 'user_1' } }),
        }),
        context,
      );
      expect([400, 401]).toContain(response.status);
    });

    it('does not accept GET', async () => {
      const mod = await load(file);
      expect(mod.GET).toBeUndefined();
    });
  }
});

describe('unsafe surface', () => {
  it('has no route that both reads and deletes without a guard', async () => {
    for (const route of routes.filter((r) => r.guard === 'public')) {
      const mod = await load(route.file);
      for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
        if (typeof mod[method] !== 'function') continue;
        // Public writes are allowed only where the product needs them. This list must stay short.
        expect([
          '/api/reports',
          '/api/email/unsubscribe',
          '/api/mcp',
          '/api/mcp/connected',
          '/api/mcp/pat',
          '/api/mcp-oauth/approve',
          '/api/mcp-oauth/register',
          '/api/mcp-oauth/token',
          '/api/mcp-oauth/revoke',
        ]).toContain(route.route);
      }
    }
  });

  it('keeps every route file free of console.log of request bodies', () => {
    for (const [file, source] of Object.entries(sources)) {
      expect(source, file).not.toMatch(/console\.log\([^)]*(body|token|secret)/i);
    }
  });

  it('never reads a secret from a query string', () => {
    for (const [file, source] of Object.entries(sources)) {
      expect(source, file).not.toMatch(/searchParams\.get\(['"](secret|token|key|api_?key)['"]\)/i);
    }
  });
});
