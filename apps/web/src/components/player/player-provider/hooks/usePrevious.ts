/* eslint-disable */
// @ts-nocheck
  const previous = useCallback(async () => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    const list = queueRef.current;
    if (list.length < 2 || indexRef.current === 0) return;
    await logPlay('skipped');
    await playTrack(list[indexRef.current - 1]!, list, source);
  }, [logPlay, playTrack, source]);
