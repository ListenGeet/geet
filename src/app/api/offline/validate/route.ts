import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handle, requireUser } from '@/lib/api';
import { db } from '@/lib/supabase-admin';

/** Called when the app reconnects: returns saved track ids that were removed so the device can delete them. */
export const POST = handle(async (req) => {
  await requireUser();
  const { ids } = z.object({ ids: z.array(z.string().uuid()).max(200) }).parse(await req.json());
  if (!ids.length) return NextResponse.json({ removed: [] });
  const { data } = await db().from('tracks').select('id').in('id', ids).eq('status', 'ready');
  const ok = new Set((data ?? []).map((r) => r.id));
  return NextResponse.json({ removed: ids.filter((i) => !ok.has(i)) });
});
