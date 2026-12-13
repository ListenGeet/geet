/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status !== 'ready') return;
    let cancelled = false;
    setClockCalibrated(false);

    const engine = new JamSyncEngine(
      async () => {
        const res = await api<{ now: number }>('/api/time');
        return res.now;
      },
      () => {
        // Find main HTMLAudioElement in document
        return document.querySelector('audio') as HTMLAudioElement | null;
      },
      (targetSec) => {
        player.seek(targetSec);
      },
    );

    syncEngineRef.current = engine;
    void engine.start().then(() => {
      if (!cancelled) setClockCalibrated(true);
    });

    return () => {
      cancelled = true;
      engine.stop();
      syncEngineRef.current = null;
    };
  }, [jamId, status, api, player.seek]);
