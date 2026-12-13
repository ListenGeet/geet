/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    const audio = activeAudio;
    if (!audio) return;
    const finishPreview = () => {
      if (gateRef.current) return;
      gateRef.current = true;
      previewEndedRef.current = true;
      audio.pause();
      setPlaying(false);
      setGateReason('preview');
      setGateOpen(true);
      void logPlay('partial');
      try {
        const alreadyPlayed = sessionStorage.getItem('geet-preview-prompt') === '1';
        if (!alreadyPlayed) {
          sessionStorage.setItem('geet-preview-prompt', '1');
          promptRef.current ??= new Audio('/audio/signin-prompt.mp3');
          promptRef.current.currentTime = 0;
          void promptRef.current.play().catch(() => undefined);
        }
      } catch {
        // Storage may be disabled; the in-memory gate still works.
      }
    };
    const onTime = () => {
      setCurrentTime(audio.currentTime);
      if (previewRef.current && isPreviewLimitReached(audio.currentTime) && !gateRef.current) {
        audio.currentTime = 40;
        setCurrentTime(40);
        finishPreview();
        return;
      }
      if (!previewRef.current && audio.duration - audio.currentTime <= 20) {
        const upcoming = queueRef.current[indexRef.current + 1];
        let preloaded = preloadRef.current;
        if (upcoming && preloaded?.dataset.trackId !== upcoming.id) {
          preloaded?.pause();
          preloaded?.removeAttribute('src');
          preloaded?.load();
          preloaded ??= new Audio();
          preloaded.preload = 'auto';
          preloaded.dataset.trackId = upcoming.id;
          preloadRef.current = preloaded;
          const requestedTrackId = upcoming.id;
          void callApi<PlayGrant>(`/api/tracks/${requestedTrackId}/play`, { token })
            .then((grant) => {
              if (
                preloadRef.current === preloaded &&
                queueRef.current[indexRef.current + 1]?.id === requestedTrackId
              ) {
                preloaded!.src = grant.url;
              }
            })
            .catch(() => undefined);
        }
      }
    };
    const onMetadata = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const onPlay = () => {
      setPlaying(true);
      setLoading(false);
    };
    const onPause = () => setPlaying(false);
    const onWaiting = () => setLoading(true);
    const onCanPlay = () => setLoading(false);
    const onEnded = () => {
      if (previewRef.current) {
        finishPreview();
        return;
      }
      void logPlay('completed');
      if (source === 'Jam') {
        setPlaying(false);
        setLoading(false);
        return;
      }
      if (repeatRef.current === 'one') {
        audio.currentTime = 0;
        void audio.play().catch(() => setPlaying(false));
      } else {
        if (queueRef.current.length > 1) void next();
        else if (
          autoplaySimilarRef.current &&
          isSignedIn &&
          currentRef.current &&
          navigator.onLine
        ) {
          const previous = currentRef.current;
          void callApi<{ songs: Track[] }>(
            `/api/search?q=${encodeURIComponent(previous.artist)}&type=songs`,
            { token },
          )
            .then(({ songs }) => {
              const candidate = songs.find((item) => item.id !== previous.id);
              if (candidate) void playTrack(candidate, [candidate], 'Autoplay');
            })
            .catch(() => undefined);
        }
      }
    };
    const onError = () => {
      if (retryRef.current || !currentRef.current) {
        setLoading(false);
        setPlaying(false);
        window.dispatchEvent(
          new CustomEvent('geet:toast', {
            detail: `Couldn't play ${currentRef.current?.title ?? 'this song'}. Skipped.`,
          }),
        );
        if (queueRef.current.length > 1) void next();
        return;
      }
      retryRef.current = true;
      const retryTrack = currentRef.current;
      void callApi<PlayGrant>(`/api/tracks/${retryTrack.id}/play`, { token })
        .then((grant) => {
          previewRef.current = grant.preview;
          setPreview(grant.preview);
          audio.src = grant.url;
          audio.load();
          return audio.play();
        })
        .then(() => {
          playedAtRef.current = Date.now();
          setPlaying(true);
          setLoading(false);
        })
        .catch(() => {
          setLoading(false);
          setPlaying(false);
          window.dispatchEvent(
            new CustomEvent('geet:toast', {
              detail: `Couldn't play ${retryTrack.title}. Skipped.`,
            }),
          );
          if (queueRef.current.length > 1) void next();
        });
    };
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onMetadata);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onMetadata);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
  }, [activeAudio, isSignedIn, logPlay, next, playTrack, source, token]);
