import { NextResponse } from 'next/server';
import { handle, requireUser } from '@/lib/api';
import { MOBILE_TOKEN_TTL_S, signSupabaseJwt } from '@/lib/auth';
import { logger } from '@/lib/logger';

/**
 * Exchange a fresh Firebase ID token (Authorization: Bearer) for a short-lived Supabase JWT.
 * The client must call this again with a new ID token before `expiresIn` runs out; there is no refresh token.
 */
export const POST = handle(async () => {
  const uid = await requireUser();
  const token = signSupabaseJwt(uid, MOBILE_TOKEN_TTL_S);
  logger.info('mobile session minted', { ttlSeconds: MOBILE_TOKEN_TTL_S });
  return NextResponse.json({
    accessToken: token,
    userId: uid,
    expiresIn: MOBILE_TOKEN_TTL_S,
    tokenType: 'bearer',
  });
});
