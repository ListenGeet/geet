/**
 * Request rate limiting. Two layers:
 *  1. An in-process fixed window (free, instant). It stops a hot client from reaching the database at all,
 *     and is the only layer for `memoryOnly` policies such as cover thumbnails.
 *  2. A shared fixed window in Postgres (`rate_hit`), so the limit holds across serverless instances.
 * If the database is unreachable the limiter FAILS OPEN: a limiter outage must never take playback down.
 *
 * Daily quotas (full plays, uploads, AI) are separate: see `bump()` in api.ts. These policies are short bursts.
 */
import type { NextRequest } from 'next/server';
import { db } from './supabase-admin';
import { HttpError } from './api';

export type Policy = { name: string; max: number; windowS: number; memoryOnly?: boolean; message?: string };

const P = (name: string, max: number, windowS: number, extra: Partial<Policy> = {}): Policy => ({
  name,
  max,
  windowS,
  ...extra,
});
export const policies = {
  streamUser: P('stream-u', 90, 60),
  streamGuest: P('stream-g', 30, 60, {
    message: 'Too many preview requests. Sign in to keep listening, or wait a moment.',
  }),
  aiBurst: P('ai', 6, 60, { message: 'The assistant is busy. Wait a few seconds and ask again.' }),
  uploadInit: P('up-init', 20, 60),
  uploadStatus: P('up-status', 120, 60),
  recs: P('recs', 30, 60),
  lyrics: P('lyrics', 60, 60),
  cover: P('cover', 600, 60, { memoryOnly: true }),
} satisfies Record<string, Policy>;

// ───────── Pure window logic (unit tested)
export type Slot = { start: number; hits: number };
export type Decision = { allowed: boolean; hits: number; remaining: number; retryAfterS: number };

export function windowHit(
  store: Map<string, Slot>,
  key: string,
  windowS: number,
  max: number,
  now: number,
): Decision {
  let s = store.get(key);
  if (!s || now - s.start >= windowS * 1000) {
    s = { start: now, hits: 0 };
    store.set(key, s);
  }
  s.hits += 1;
  const retryAfterS = Math.max(1, Math.ceil((s.start + windowS * 1000 - now) / 1000));
  return { allowed: s.hits <= max, hits: s.hits, remaining: Math.max(0, max - s.hits), retryAfterS };
}

/** Drop expired slots so the map cannot grow without bound. */
export function pruneWindows(store: Map<string, Slot>, windowS: number, now: number) {
  for (const [k, s] of store) if (now - s.start >= windowS * 1000) store.delete(k);
}

const mem = new Map<string, Slot>();
let lastPrune = 0;

/** Best-effort client address. Vercel sets x-forwarded-for; the left-most value is the client. */
export function clientIp(req: Pick<NextRequest, 'headers'>): string {
  const xff = req.headers.get('x-forwarded-for');
  return (xff?.split(',')[0] ?? req.headers.get('x-real-ip') ?? 'unknown').trim().slice(0, 64);
}

/** Throws a 429 HttpError (with Retry-After) when `id` is over the policy. `id` is a user id, or an IP for guests. */
export async function rateLimit(policy: Policy, id: string): Promise<void> {
  const now = Date.now();
  if (now - lastPrune > 60_000) {
    lastPrune = now;
    pruneWindows(mem, 3600, now);
  }
  const key = `${policy.name}:${id}`;
  const local = windowHit(mem, key, policy.windowS, policy.max, now);
  let d = local;
  if (local.allowed && !policy.memoryOnly) {
    try {
      const { data, error } = await db().rpc('rate_hit', {
        p_key: key,
        p_window_s: policy.windowS,
        p_max: policy.max,
      });
      const row = Array.isArray(data) ? data[0] : data;
      if (!error && row) {
        const hits = Number(row.o_hits);
        const start = Date.parse(row.o_window_start);
        d = {
          allowed: !!row.o_allowed,
          hits,
          remaining: Math.max(0, policy.max - hits),
          retryAfterS: Math.max(1, Math.ceil((start + policy.windowS * 1000 - now) / 1000)),
        };
      }
    } catch {
      /* fail open on the local decision */
    }
  }
  if (!d.allowed) {
    throw new HttpError(429, policy.message ?? 'You’re going a little fast. Try again in a moment.', {
      'Retry-After': String(d.retryAfterS),
      'X-RateLimit-Limit': String(policy.max),
      'X-RateLimit-Remaining': '0',
    });
  }
}

/** Test hook. */
export const _resetLocalLimits = () => mem.clear();
