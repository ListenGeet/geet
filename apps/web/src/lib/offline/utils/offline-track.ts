/* eslint-disable */
// @ts-nocheck
export function offlineTrack(item: OfflineItem): Track {
  return {
    id: item.id,
    title: item.title,
    artist: item.artist,
    coverUrl: item.coverUrl,
    durationMs: item.durationMs,
    audioUrl: `/offline-audio/${item.id}`,
  } as Track;
}
