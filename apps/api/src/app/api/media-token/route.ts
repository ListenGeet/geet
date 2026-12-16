import { createHmac } from 'node:crypto';
import { authenticate } from '@/lib/auth';
import { limited } from '@/lib/route';
import { preflight } from '@/lib/cors';
import { clientIp, fail, ok } from '@/lib/http';
import { isEgressLimited } from '@/lib/egress';
import { loadOrCreateProfile } from '@/lib/me';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const blocked = await limited(request, `ip:${clientIp(request)}:media-token`, 120, 60);
    if (blocked) return blocked;
    const caller = await authenticate(request);
    if (!caller) return fail(request, 'unauthenticated', 'Sign in to access full tracks.');
    await loadOrCreateProfile(caller.sub);
    if (await isEgressLimited()) {
      return ok(request, { token: null, egressLimited: true });
    }
    const secret = process.env.MEDIA_SIGNING_SECRET;
    if (!secret) throw new Error('MEDIA_SIGNING_SECRET is missing');
    const expiresAt = Math.floor(Date.now() / 1000) + 1800;
    const sig = createHmac('sha256', secret)
      .update(`media.${expiresAt}`)
      .digest('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    return ok(request, { token: `${expiresAt}.${sig}`, expiresAt });
  } catch (error) {
    console.error('[api] media token error:', error instanceof Error ? error.message : 'unknown');
    return fail(request, 'server_error', 'A media pass could not be issued.');
  }
}

export function OPTIONS(request: Request) {
  return preflight(request);
}
