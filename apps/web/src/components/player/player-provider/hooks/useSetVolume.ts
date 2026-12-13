/* eslint-disable */
// @ts-nocheck
  const setVolume = useCallback((value: number) => {
    const audio = audioRef.current;
    const nextVolume = Math.max(0, Math.min(value, 1));
    setVolumeState(nextVolume);
    setMuted(nextVolume === 0);
    if (audio) {
      audio.volume = nextVolume;
      audio.muted = nextVolume === 0;
    }
  }, []);
