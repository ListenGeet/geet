const int = (v: string | undefined, d: number) => {
  const n = parseInt(v ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : d;
};

export const limits = {
  dailyFullPlays: int(process.env.DAILY_FULL_PLAYS, 100),
  dailyUploads: int(process.env.DAILY_UPLOADS, 100),
  aiDaily: int(process.env.AI_DAILY_REQUESTS, 30),
  offlineMaxSongs: int(process.env.OFFLINE_MAX_SONGS, 30),
  offlineExpiryDays: int(process.env.OFFLINE_EXPIRY_DAYS, 30),
  maxUploadMb: int(process.env.MAX_UPLOAD_MB, 40),
  previewSeconds: 40,
};

export const appUrl = () => process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
export const storageProvider = () => (process.env.STORAGE_PROVIDER === 'b2' ? 'b2' : 'supabase');
export const adminEmails = () =>
  (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
/** False on staging and Vercel previews: they must not be indexed by search engines. */
export const isIndexable = () =>
  process.env.APP_ENV !== 'staging' && (process.env.VERCEL_ENV ?? 'production') === 'production';
