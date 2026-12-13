/* eslint-disable */
// @ts-nocheck
  const loadLyrics = useCallback(async () => {
    const active = currentRef.current;
    if (!active) return null;
    if (lyricsLoadedFor.current === active.id) return lyrics;
    if (lyricsLoading) return null;
    setLyricsLoading(true);
    try {
      const result = await callApi<{ lyrics: Lyrics | null }>(`/api/lyrics/${active.id}`);
      if (currentRef.current?.id !== active.id) return null;
      lyricsLoadedFor.current = active.id;
      setLyrics(result.lyrics);
      return result.lyrics;
    } catch {
      return null;
    } finally {
      if (currentRef.current?.id === active.id) setLyricsLoading(false);
    }
  }, [lyrics, lyricsLoading]);
