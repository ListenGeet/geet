/* eslint-disable */
// @ts-nocheck
export function cdnAsset(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  if (
    !hostedPaths.some((prefix) => path.startsWith(prefix)) &&
    !/^\/favicon\.(ico|svg)$/.test(path)
  )
    return path;
  return `${base}${path}`;
}
