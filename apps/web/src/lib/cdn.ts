const productionBase = 'https://cdn.listengeet.com';
const configuredBase = process.env.NEXT_PUBLIC_CDN_BASE_URL?.replace(/\/$/, '');
const base = configuredBase || productionBase;
const hostedPaths = ['/brand/', '/illustrations/', '/icons/', '/email/', '/og/'];

/** Build a URL for one of the public image files hosted by the shared CDN project. */
export function cdnAsset(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  if (
    !hostedPaths.some((prefix) => path.startsWith(prefix)) &&
    !/^\/favicon\.(ico|svg)$/.test(path)
  )
    return path;
  return `${base}${path}`;
}
