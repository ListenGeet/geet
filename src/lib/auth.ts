import { headers } from 'next/headers';
import { auth, currentUser } from '@clerk/nextjs/server';
import { createHmac } from 'node:crypto';
import { verifyFirebaseIdToken } from './firebase-auth';
import { resolveUser } from './identity';

export async function getCurrentGeetUserId(): Promise<string | null> {
  const h = await headers();
  const authz = h.get('authorization');
  if (authz && authz.toLowerCase().startsWith('bearer ')) {
    const token = authz.slice(7).trim();
    if (!token) return null;
    const claims = await verifyFirebaseIdToken(token);
    if (!claims) return null;
    return resolveUser('firebase', claims.sub, claims.email ?? null, claims.email_verified === true, {
      displayName: claims.name ?? null,
      avatarUrl: claims.picture ?? null,
    });
  }
  const { userId } = await auth();
  if (!userId) return null;
  const u = await currentUser().catch(() => null);
  const email = u?.primaryEmailAddress?.emailAddress ?? null;
  const verified =
    u?.primaryEmailAddress?.verification?.status === 'verified' ||
    (u?.emailAddresses ?? []).some((e) => e.emailAddress === email && e.verification?.status === 'verified');
  return resolveUser('clerk', userId, email, !!verified, {
    displayName: [u?.firstName, u?.lastName].filter(Boolean).join(' ') || u?.username || null,
    avatarUrl: u?.imageUrl ?? null,
  });
}

function b64url(s: Buffer | string) {
  const buf = Buffer.isBuffer(s) ? s : Buffer.from(s);
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Lifetime of a minted mobile token. Clients re-mint with a fresh Firebase ID token; there is no refresh token. */
export const MOBILE_TOKEN_TTL_S = 30 * 60;

/** Mint a Supabase-compatible JWT (HS256) so mobile clients can use Supabase RLS/realtime. Plan: move to Supabase asymmetric signing keys. */
export function signSupabaseJwt(sub: string, expiresSec = MOBILE_TOKEN_TTL_S) {
  const secret = process.env.SUPABASE_JWT_SECRET;
  if (!secret) throw new Error('SUPABASE_JWT_SECRET is not configured');
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = b64url(
    JSON.stringify({
      aud: 'authenticated',
      exp: now + expiresSec,
      iat: now,
      iss: 'supabase',
      role: 'authenticated',
      sub,
    }),
  );
  const sig = b64url(createHmac('sha256', secret).update(`${header}.${payload}`).digest());
  return `${header}.${payload}.${sig}`;
}
