import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handle, HttpError, requireUser } from '@/lib/api';
import { db } from '@/lib/supabase-admin';
import { playOutcome } from '@/server/recommend';

const Body = z.object({
  id: z.string().uuid(), // the play_history row created when the song started
  listened_s: z.number().min(0).max(36_000),
  reason: z.enum(['ended', 'switch', 'hide']), // finished by itself / moved to another song / page hidden (may resume later)
});

/**
 * Skip and completion tracking. The browser reports how long it listened and why the song stopped; the server decides what that means:
 *   completed  played to the end, or at least 90% of it
 *   skipped    moved on to another song before 30 s (or half the song, if shorter)
 *   partial    anything in between; also a page hidden mid-song, which is never counted as a skip
 * A row is final once the song ended or the listener moved on. Hiding the page only records progress.
 */
export const POST = handle(async (req) => {
  const uid = await requireUser();
  const b = Body.parse(await req.json().catch(() => ({})));
  const { data: row } = await db()
    .from('play_history')
    .select('id,user_id,finished,listened_s,track:tracks(duration_s)')
    .eq('id', b.id)
    .maybeSingle();
  if (!row || row.user_id !== uid) throw new HttpError(404, 'Not found.');
  if (row.finished) return NextResponse.json({ ok: true });

  const { outcome, listened, final } = playOutcome(
    Math.max(row.listened_s ?? 0, b.listened_s),
    ((row as any).track?.duration_s as number | undefined) ?? 0,
    b.reason,
  );
  const { error } = await db()
    .from('play_history')
    .update({ listened_s: listened, outcome, finished: final })
    .eq('id', b.id);
  if (error) throw new Error(error.message);
  return NextResponse.json({ ok: true, outcome });
});
