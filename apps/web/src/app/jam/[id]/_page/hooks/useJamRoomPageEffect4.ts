/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status !== 'ready' || !jam?.trackId || player.track?.id === jam.trackId) return;
    if (syncingTrackRef.current === jam.trackId) return;

    const trackId = jam.trackId;
    syncingTrackRef.current = trackId;
    const trackRequest =
      jam.currentTrack?.id === trackId
        ? Promise.resolve(jam.currentTrack)
        : api<Track>(`/api/tracks/${trackId}`);
    void trackRequest
      .then((track) => player.playTrack(track, [track], 'Jam'))
      .then(() => {
        if (syncingTrackRef.current !== trackId) return;
        syncingTrackRef.current = null;
        setJam((current) => (current ? { ...current } : current));
      })
      .catch(() => {
        if (syncingTrackRef.current === trackId) syncingTrackRef.current = null;
      });
  }, [status, jam, player.track?.id, player.playTrack, api]);
