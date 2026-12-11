type Entry<T> = { value: T; savedAt: number };
const DB = 'geet-page-cache-v1';
const STORE = 'responses';
const pending = new Map<string, Promise<unknown>>();

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function read<T>(key: string): Promise<Entry<T> | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).get(key);
    request.onsuccess = () => resolve(request.result as Entry<T> | undefined);
    request.onerror = () => reject(request.error);
  });
}

async function write<T>(key: string, value: T): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const request = db
      .transaction(STORE, 'readwrite')
      .objectStore(STORE)
      .put({ value, savedAt: Date.now() }, key);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/** Reuses fresh account responses across page visits and coalesces concurrent GETs. */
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
