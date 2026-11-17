import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase-admin';
import { getStorage } from '@/lib/storage';

export const dynamic = 'force-dynamic';
export const maxDuration = 15;

const within = <T>(p: PromiseLike<T>, ms: number) =>
  Promise.race([
    Promise.resolve(p),
    new Promise<never>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)),
  ]);

const check = async (fn: () => PromiseLike<unknown>) => {
  const t = Date.now();
  try {
    await within(fn(), 4000);
    return { ok: true, ms: Date.now() - t };
  } catch {
    return { ok: false, ms: Date.now() - t };
  }
};

/** Public uptime probe: 200 when the database and the audio storage both answer, 503 otherwise. No secrets or details leak. */
export async function GET() {
  const [database, storage] = await Promise.all([
    check(() =>
      db()
        .from('profiles')
        .select('id', { head: true, count: 'exact' })
        .limit(1)
        .then((r) => {
          if (r.error) throw new Error(r.error.message);
        }),
    ),
    check(() => getStorage().ping()),
  ]);
  const ok = database.ok && storage.ok;
  return NextResponse.json(
    { ok, database, storage, at: new Date().toISOString() },
    { status: ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } },
  );
}
