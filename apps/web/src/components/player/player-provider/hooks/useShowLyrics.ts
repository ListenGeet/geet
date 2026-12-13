/* eslint-disable */
// @ts-nocheck
  const showLyrics = useCallback(async () => {
    if (!currentRef.current) return;
    const result = lyricsLoadedFor.current === currentRef.current.id ? lyrics : await loadLyrics();
    if (!result) return;
    setLyricsOpen(true);
    setFullOpen(true);
  }, [lyrics, loadLyrics]);
