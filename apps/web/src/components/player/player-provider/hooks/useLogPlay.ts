/* eslint-disable */
// @ts-nocheck
  const logPlay = useCallback(
    async (outcome: 'completed' | 'skipped' | 'partial') => {
      const active = currentRef.current;
      if (!active || !isSignedIn || !playedAtRef.current) return;
      const listenedMs = Math.max(0, Math.round((audioRef.current?.currentTime ?? 0) * 1000));
      playedAtRef.current = 0;
      if (listenedMs < 30_000 && outcome === 'partial') return;
      try {
        if (!navigator.onLine) {
          const queue = JSON.parse(localStorage.getItem('lg_history_queue') ?? '[]') as {
            trackId: string;
            listenedMs: number;
            outcome: string;
          }[];
          queue.push({ trackId: active.id, listenedMs, outcome });
          localStorage.setItem('lg_history_queue', JSON.stringify(queue.slice(-100)));
          return;
        }
        await callApi('/api/history', {
          method: 'POST',
          token,
          body: { trackId: active.id, listenedMs, outcome },
        });
      } catch {
        // Play logging is a best-effort signal; playback must continue if it is unavailable.
      }
    },
    [isSignedIn, token],
  );
