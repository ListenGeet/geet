/* eslint-disable */
// @ts-nocheck
  const next = useCallback(async () => {
    const list = queueRef.current;
    if (list.length < 2) return;
    await logPlay('skipped');
    let nextIndex = indexRef.current + 1;
    if (nextIndex >= list.length) {
      if (repeatRef.current !== 'all') return;
      nextIndex = 0;
    }
    await playTrack(list[nextIndex]!, list, source);
  }, [logPlay, playTrack, source]);
