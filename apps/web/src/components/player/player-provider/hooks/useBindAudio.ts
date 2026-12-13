/* eslint-disable */
// @ts-nocheck
  const bindAudio = useCallback((audio: HTMLAudioElement | null) => {
    if (!audio) return;
    audioRef.current = audio;
    setActiveAudio(audio);
  }, []);
