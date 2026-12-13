/* eslint-disable */
// @ts-nocheck
export async function offlineUsage(): Promise<number> {
  const cache = await caches.open(AUDIO);
  const keys = await cache.keys();
  let total = 0;
  for (const key of keys)
    total += Number((await cache.match(key))?.headers.get('content-length') ?? 0);
  return total;
}
