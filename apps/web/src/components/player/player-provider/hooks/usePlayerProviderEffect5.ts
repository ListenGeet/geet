/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (!track || typeof window === 'undefined') return;
    try {
      localStorage.setItem(
        'geet-player-queue',
        JSON.stringify({ queue, index, source, time: currentTime }),
      );
    } catch {
      // A full or disabled storage quota must not interrupt playback.
    }
  }, [track, queue, index, source, currentTime]);
