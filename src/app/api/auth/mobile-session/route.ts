import { NextResponse } from 'next/server';
import { handle, requireUser } from '@/lib/api';
import { signSupabaseJwt } from '@/lib/auth';

export const POST = handle(async (req) => {
  const uid = await requireUser();
  const token = signSupabaseJwt(uid);
  return NextResponse.json({ accessToken: token, userId: uid, expiresIn: 3600, tokenType: 'bearer' });
});
