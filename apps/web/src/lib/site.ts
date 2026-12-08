/** Local and Vercel preview deployments stay out of search indexes. */
export function isNonProductionSite(appUrl: string | undefined): boolean {
  if (!appUrl) return false;
  try {
    const host = new URL(appUrl).hostname.toLowerCase();
    return host === 'localhost' || host === '127.0.0.1' || host.endsWith('.vercel.app');
  } catch {
    return false;
  }
}
