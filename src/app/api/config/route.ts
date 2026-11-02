import { NextResponse } from 'next/server';
import { limits } from '@/lib/env';

export const GET = async () => NextResponse.json({
  offlineMaxSongs: limits.offlineMaxSongs, offlineExpiryDays: limits.offlineExpiryDays,
  dailyFullPlays: limits.dailyFullPlays, dailyUploads: limits.dailyUploads, maxUploadMb: limits.maxUploadMb, previewSeconds: limits.previewSeconds,
});
