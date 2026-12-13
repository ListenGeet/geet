/* eslint-disable */
// @ts-nocheck
  const toggle = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (previewEndedRef.current && currentRef.current && previewRef.current) {
      await playTrack(currentRef.current, queueRef.current, source);
      return;
    }
    if (audio.paused && currentRef.current) {
      if (!audio.src) {
        await playTrack(currentRef.current, queueRef.current, source);
        return;
      }
      try {
        await audio.play();
        if (!playedAtRef.current) playedAtRef.current = Date.now();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    } else {
      audio.pause();
      void logPlay('partial');
      setPlaying(false);
    }
  }, [logPlay, playTrack, source]);
