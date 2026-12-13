/* eslint-disable */
// @ts-nocheck
export function releaseRealtime(): void {
  activeSubscribers = Math.max(0, activeSubscribers - 1);
  if (activeSubscribers === 0 && client) {
    try {
      client.realtime.disconnect();
    } catch {
      // ignore
    }
    client = null;
  }
}
