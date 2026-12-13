/* eslint-disable */
// @ts-nocheck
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
