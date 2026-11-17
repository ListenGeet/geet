import { NextResponse } from 'next/server';
import { limits } from '@/lib/env';

/** Identical for everyone and changes only on deploy, so let the CDN answer. */
export const GET = async () =>
  NextResponse.json(
    {
      offlineMaxSongs: limits.offlineMaxSongs,
      offlineExpiryDays: limits.offlineExpiryDays,
      dailyFullPlays: limits.dailyFullPlays,
      dailyUploads: limits.dailyUploads,
      maxUploadMb: limits.maxUploadMb,
      previewSeconds: limits.previewSeconds,
    },
    { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=3600' } },
  );
