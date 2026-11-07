import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handle, requireUser } from '@/lib/api';
import { db } from '@/lib/supabase-admin';

export const POST = handle(async (req) => {
  const uid = await requireUser();
  const { token, platform } = z
    .object({ token: z.string().min(10), platform: z.string().optional() })
    .parse(await req.json());
  await db()
    .from('push_tokens')
    .upsert({ user_id: uid, token, platform: platform || 'android' }, { onConflict: 'token' });
  return NextResponse.json({ ok: true });
});
