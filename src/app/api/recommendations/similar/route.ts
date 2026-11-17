import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { z } from 'zod';
import { handle } from '@/lib/api';
import { similarTo } from '@/server/recommend';

const Body = z.object({
  track: z.string().uuid(),
  exclude: z.array(z.string().uuid()).max(150).default([]),
  limit: z.number().int().min(1).max(30).default(12),
});

/**
 * Songs that fit after a given song: the "Similar songs" tab and the auto-queue.
 * Open to guests too (it only returns catalogue songs); signed-in people also get their own taste and skips applied.
 */
export const POST = handle(async (req) => {
  const { userId } = await auth();
  const body = Body.parse(await req.json().catch(() => ({})));
  const tracks = await similarTo(body.track, userId ?? null, { limit: body.limit, exclude: body.exclude });
  return NextResponse.json({ tracks }, { headers: { 'Cache-Control': 'private, no-store' } });
});
