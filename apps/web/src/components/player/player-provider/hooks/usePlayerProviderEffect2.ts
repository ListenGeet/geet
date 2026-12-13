/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (!isSignedIn || !navigator.onLine) return;
    const flush = async () => {
      let queued: {
        trackId: string;
        listenedMs: number;
        outcome: 'completed' | 'skipped' | 'partial';
      }[];
      try {
        queued = JSON.parse(localStorage.getItem('lg_history_queue') ?? '[]');
      } catch {
        queued = [];
      }
      while (queued.length) {
        try {
          await callApi('/api/history', { method: 'POST', token, body: queued[0] });
          queued.shift();
          localStorage.setItem('lg_history_queue', JSON.stringify(queued));
        } catch {
          return;
        }
      }
    };
    void flush();
    window.addEventListener('online', flush);
    return () => window.removeEventListener('online', flush);
  }, [isSignedIn, token]);
