import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handle, HttpError, requireUser, requireAdmin, ensureProfile, bump } from '@/lib/api';
import { db } from '@/lib/supabase-admin';
import { getStorage } from '@/lib/storage';
import { limits } from '@/lib/env';
import { rateLimit, policies } from '@/lib/ratelimit';

const Body = z.object({
  filename: z.string().min(1).max(200),
  size: z.number().int().positive(),
  type: z.string().max(100),
  terms: z.literal(true),
});

export const POST = handle(async (req) => {
  const uid = await requireUser();
  await rateLimit(policies.uploadInit, uid);
  await ensureProfile(uid, { sync: true }); // promotes the account to admin first if its email is in ADMIN_EMAILS
  await requireAdmin(); // only admins upload songs; everyone else browses, plays and saves
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) throw new HttpError(400, 'Tick the terms box and choose an audio file.');
  const { filename, size, type } = parsed.data;
  if (!/^audio\//.test(type) && !/\.(mp3|m4a|aac|wav|flac|ogg|opus|wma)$/i.test(filename))
    throw new HttpError(400, 'Only audio files can be uploaded.');
  if (size > limits.maxUploadMb * 1024 * 1024)
    throw new HttpError(
      413,
      `That file is over ${limits.maxUploadMb} MB. Compress it or pick a smaller one.`,
    );
  if (!(await bump(uid, 'uploads', limits.dailyUploads)))
    throw new HttpError(429, `You've reached today's limit of ${limits.dailyUploads} uploads.`);

  const title =
    filename
      .replace(/\.[^.]+$/, '')
      .replace(/[_]+/g, ' ')
      .trim() || 'Untitled';
  const { data: track, error } = await db()
    .from('tracks')
    .insert({ uploader: uid, title, status: 'processing' })
    .select('id')
    .single();
  if (error || !track) throw new Error(error?.message ?? 'insert failed');
  const key = `incoming/${uid}/${track.id}`;
  const target = await getStorage().signedUpload(key, type || 'application/octet-stream');
  return NextResponse.json({ trackId: track.id, target });
});
