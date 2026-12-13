/* eslint-disable */
// @ts-nocheck
export function readOffline(): OfflineItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown;
    return Array.isArray(raw) ? (raw as OfflineItem[]) : [];
  } catch {
    return [];
  }
}
