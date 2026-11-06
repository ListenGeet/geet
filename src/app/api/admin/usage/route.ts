import { NextResponse } from 'next/server';
import { handle, requireAdmin } from '@/lib/api';
import { db } from '@/lib/supabase-admin';
import { storageProvider } from '@/lib/env';

const FREE_BYTES = { supabase: 1 * 1024 ** 3, b2: 10 * 1024 ** 3 } as const;
// Free monthly download allowance (estimates, from the brief): Supabase 5 GB egress; B2 downloads free up to 3x stored data.
const monthStartIst = () => {
  const d = new Date(Date.now() + 5.5 * 3600_000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-01`;
};

export const GET = handle(async () => {
  await requireAdmin();
  const { data } = await db().from('track_files').select('bytes');
  const used = (data ?? []).reduce((a, r) => a + Number(r.bytes), 0);
  const [{ count: tracks }, { count: users }, egress, jobs] = await Promise.all([
    db().from('tracks').select('id', { count: 'exact', head: true }).eq('status', 'ready'),
    db().from('profiles').select('id', { count: 'exact', head: true }),
    db().from('egress_daily').select('day,kind,requests,bytes').gte('day', monthStartIst()),
    db().from('upload_jobs').select('status'),
  ]);
  const provider = storageProvider();
  const month = (egress.data ?? []).reduce((a, r) => a + Number(r.bytes), 0);
  const kinds: Record<string, { requests: number; bytes: number }> = {};
  for (const r of egress.data ?? []) {
    const k = (kinds[r.kind as string] ??= { requests: 0, bytes: 0 });
    k.requests += Number(r.requests);
    k.bytes += Number(r.bytes);
  }
  const monthlyFreeBytes = provider === 'b2' ? used * 3 : 5 * 1024 ** 3;
  const queue = { queued: 0, running: 0, failed: 0 } as Record<string, number>;
  for (const j of jobs.data ?? []) if (j.status in queue) queue[j.status as string]++;
  return NextResponse.json({
    provider,
    usedBytes: used,
    freeBytes: FREE_BYTES[provider],
    tracks: tracks ?? 0,
    users: users ?? 0,
    // Egress is an ESTIMATE: file size is counted each time a signed URL is issued for a real play or preview.
    egress: { monthBytes: month, monthlyFreeBytes, byKind: kinds, available: !egress.error },
    uploadQueue: queue,
  });
});
