/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (sleepMinutes !== -1 || !player.isPlaying) return;
    const end = player.isPreview ? 40 : player.duration;
    if (end <= 0 || player.currentTime < end - 0.25) return;
    void player.toggle();
    setSleepMinutes(null);
  }, [
    sleepMinutes,
    player.isPlaying,
    player.currentTime,
    player.duration,
    player.isPreview,
    player.toggle,
  ]);
