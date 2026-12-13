/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (sleepMinutes === null || !player.isPlaying) return;
    if (sleepMinutes === -1) {
      const end = player.isPreview ? 40 : player.duration;
      const remaining = end - player.currentTime;
      if (remaining <= 0) {
        void player.toggle();
        setSleepMinutes(null);
        return;
      }
      const timer = window.setTimeout(() => {
        void player.toggle();
        setSleepMinutes(null);
      }, remaining * 1000);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => void player.toggle(), sleepMinutes * 60_000);
    return () => window.clearTimeout(timer);
  }, [sleepMinutes, player.isPlaying, player.toggle]);
