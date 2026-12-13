/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    try {
      const saved = localStorage.getItem('geet-player-queue');
      if (!saved) return;
      const value = JSON.parse(saved) as {
        queue?: Track[];
        index?: number;
        source?: string;
        time?: number;
      };
      if (!Array.isArray(value.queue) || !value.queue.length) return;
      const restoredIndex = Math.max(0, Math.min(value.index ?? 0, value.queue.length - 1));
      queueRef.current = value.queue;
      indexRef.current = restoredIndex;
      currentRef.current = value.queue[restoredIndex] ?? null;
      setQueue(value.queue);
      setIndex(restoredIndex);
      setTrack(currentRef.current);
      setSource(value.source ?? 'Home');
      setCurrentTime(Math.max(0, value.time ?? 0));
      resumePositionRef.current = Math.max(0, value.time ?? 0);
    } catch {
      localStorage.removeItem('geet-player-queue');
    }
  }, []);
