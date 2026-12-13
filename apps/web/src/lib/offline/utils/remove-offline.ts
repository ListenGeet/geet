/* eslint-disable */
// @ts-nocheck
export async function removeOffline(id: string): Promise<void> {
  await (await caches.open(AUDIO)).delete(`/offline-audio/${id}`);
  localStorage.setItem(KEY, JSON.stringify(readOffline().filter((item) => item.id !== id)));
}
