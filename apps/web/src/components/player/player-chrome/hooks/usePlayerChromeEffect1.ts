/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (!player.fullOpen || !me?.keepScreenAwake || !('wakeLock' in navigator)) return;
    const controller = new AbortController();
    void (
      navigator as Navigator & {
        wakeLock: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      }
    ).wakeLock
      .request('screen')
      .then((lock) => {
        if (controller.signal.aborted) void lock.release();
        else controller.signal.addEventListener('abort', () => void lock.release(), { once: true });
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [me?.keepScreenAwake, player.fullOpen]);
