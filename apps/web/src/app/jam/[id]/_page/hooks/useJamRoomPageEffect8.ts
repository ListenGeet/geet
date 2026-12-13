/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (!isHost || !jam?.isPlaying || !jam.trackId || player.track?.id !== jam.trackId) return;
    const audio = document.querySelector('audio');
    if (!audio) return;
    const endKey = `${jam.version}:${jam.trackId}`;
    const onEnded = () => {
      if (endedJamTrackRef.current === endKey) return;
      endedJamTrackRef.current = endKey;
      const positionMs = Math.round((audio.duration || player.duration) * 1000);
      setJam((current) =>
        current?.trackId === jam.trackId ? { ...current, isPlaying: false, positionMs } : current,
      );
      if (jam.queue.length) {
        void handleSkipNext();
        return;
      }
      void api<JamSnapshot>(`/api/jams/${jamId}/state`, {
        method: 'POST',
        body: { trackId: jam.trackId, positionMs, isPlaying: false, expectedVersion: jam.version },
      })
        .then(setJam)
        .catch(() => void loadJam());
    };
    audio.addEventListener('ended', onEnded);
    return () => audio.removeEventListener('ended', onEnded);
  }, [api, handleSkipNext, isHost, jam, jamId, player.duration, player.track?.id]);
