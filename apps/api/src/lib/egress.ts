import { db } from '@/lib/db';

export async function isEgressLimited(): Promise<boolean> {
  const start = new Date();
  start.setUTCDate(1);
  start.setUTCHours(0, 0, 0, 0);
  const { data, error } = await db()
    .from('egress_daily')
    .select('bytes')
    .gte('day', start.toISOString().slice(0, 10))
    .limit(100);
  if (error) throw new Error(`egress cap check: ${error.message}`);
  const used = (data ?? []).reduce((sum, row) => sum + Number(row.bytes ?? 0), 0);
  const cap =
    Number(process.env.EGRESS_CAP_GB ?? (process.env.STORAGE_PROVIDER === 'b2' ? 30 : 5)) *
    1024 ** 3;
  return used >= cap;
}
