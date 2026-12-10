const productionBase = 'https://cdn.listengeet.com';
const configuredBase = process.env.NEXT_PUBLIC_CDN_BASE_URL?.replace(/\/$/, '');
const base = configuredBase || (process.env.NODE_ENV === 'production' ? productionBase : '');

/** Build a shared asset URL, using the web app's local public copy during development by default. */
export function cdnAsset(path: string): string {
  if (!path.startsWith('/brand/') && !path.startsWith('/illustrations/')) return path;
  return `${base}${path}`;
}
