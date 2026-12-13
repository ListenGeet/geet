/* eslint-disable */
// @ts-nocheck
async function read<T>(key: string): Promise<Entry<T> | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).get(key);
    request.onsuccess = () => resolve(request.result as Entry<T> | undefined);
    request.onerror = () => reject(request.error);
  });
}
