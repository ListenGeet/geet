/* eslint-disable */
// @ts-nocheck
export async function cachedPageGet<T>(
  api: <R>(path: string) => Promise<R>,
  user: string,
  path: string,
  maxAgeMs = 60_000,
  force = false,
): Promise<T> {
  const key = `${user}:${path}`;
  if (!force && typeof indexedDB !== 'undefined') {
    try {
      const entry = await read<T>(key);
      if (entry && Date.now() - entry.savedAt < maxAgeMs) return entry.value;
    } catch {
      /* storage may be unavailable */
    }
  }
  const active = pending.get(key);
  if (active) return active as Promise<T>;
  const request = api<T>(path)
    .then(async (value) => {
      if (typeof indexedDB !== 'undefined') {
        try {
          await write(key, value);
        } catch {
          /* API data remains usable */
        }
      }
      return value;
    })
    .finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}
