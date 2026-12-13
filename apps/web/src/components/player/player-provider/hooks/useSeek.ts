/* eslint-disable */
// @ts-nocheck
  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const limit = previewRef.current
      ? 40
      : Number.isFinite(audio.duration)
        ? audio.duration
        : seconds;
    audio.currentTime = Math.max(0, Math.min(seconds, limit));
    setCurrentTime(audio.currentTime);
  }, []);
