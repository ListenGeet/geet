/* eslint-disable */
// @ts-nocheck
  const playTrack = useCallback(
    async (nextTrack: Track, list: Track[] = [nextTrack], nextSource: PlaybackSource = source) => {
      let audio = audioRef.current;
      if (!audio) return;
      const resumeAt =
        currentRef.current?.id === nextTrack.id && !audio.src ? resumePositionRef.current : 0;
      setLoading(true);
      setGateOpen(false);
      gateRef.current = false;
      previewEndedRef.current = false;
      retryRef.current = false;
      currentRef.current = nextTrack;
      queueRef.current = list.length ? list : [nextTrack];
      if (!shuffleRef.current) originalQueueRef.current = queueRef.current;
      const found = queueRef.current.findIndex((item) => item.id === nextTrack.id);
      indexRef.current = Math.max(0, found);
      setTrack(nextTrack);
      setQueue(queueRef.current);
      setIndex(indexRef.current);
      setSource(nextSource);
      setCurrentTime(resumeAt);
      setDuration((nextTrack.durationMs ?? 0) / 1000);
      setLyrics(null);
      lyricsLoadedFor.current = null;
      setLyricsLoading(false);
      setLyricsOpen(false);
      try {
        const preloaded = preloadRef.current;
        const isOfflineTrack = nextTrack.audioUrl?.startsWith('/offline-audio/') ?? false;
        const hasPreload = Boolean(
          !isOfflineTrack && preloaded?.src && preloaded.dataset.trackId === nextTrack.id,
        );
        const grant = isOfflineTrack
          ? { url: nextTrack.audioUrl!, preview: false }
          : hasPreload
            ? { url: preloaded!.src, preview: !isSignedIn }
            : await callApi<PlayGrant>(`/api/tracks/${nextTrack.id}/play`, { token });
        if (hasPreload) {
          const previousAudio = audio;
          preloaded!.pause();
          previousAudio?.pause();
          previousAudio?.removeAttribute('src');
          previousAudio?.load();
          audio = preloaded!;
          audioRef.current = audio;
          setActiveAudio(audio);
          preloadRef.current = previousAudio;
        } else if (preloadRef.current?.dataset.trackId !== nextTrack.id) {
          preloadRef.current?.pause();
          preloadRef.current?.removeAttribute('src');
          preloadRef.current?.load();
          preloadRef.current = null;
        }
        previewRef.current = grant.preview;
        setPreview(grant.preview);
        if (!hasPreload) {
          audio.preload = 'auto';
          audio.src = grant.url;
          audio.load();
        }
        if (resumeAt > 0) audio.currentTime = resumeAt;
        await audio.play();
        resumePositionRef.current = 0;
        playedAtRef.current = Date.now();
        setPlaying(true);
      } catch {
        setPlaying(false);
        setLoading(false);
      }
    },
    [isSignedIn, source, token],
  );
