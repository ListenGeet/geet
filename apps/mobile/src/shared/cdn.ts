const base = (process.env.EXPO_PUBLIC_CDN_BASE_URL || 'https://cdn.listengeet.com').replace(
  /\/$/,
  '',
);

/** Build a stable URL for a shared design asset. */
export function cdnAsset(path: string): string {
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}
