import { NextResponse } from 'next/server';
import { handle, requireAdmin } from '@/lib/api';
import { db } from '@/lib/supabase-admin';
import { storageProvider } from '@/lib/env';

const FREE_BYTES = { supabase: 1 * 1024 ** 3, b2: 10 * 1024 ** 3 } as const;

export const GET = handle(async () => {
  await requireAdmin();
  const { data } = await db().from('track_files').select('bytes');
  const used = (data ?? []).reduce((a, r) => a + Number(r.bytes), 0);
  const [{ count: tracks }, { count: users }] = await Promise.all([
    db().from('tracks').select('id', { count: 'exact', head: true }).eq('status', 'ready'),
    db().from('profiles').select('id', { count: 'exact', head: true }),
  ]);
  const provider = storageProvider();
  return NextResponse.json({ provider, usedBytes: used, freeBytes: FREE_BYTES[provider], tracks: tracks ?? 0, users: users ?? 0 });
});
