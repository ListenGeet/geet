/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    const queuedSong = jam?.queue[0];
    if (!isHost || !jam?.isPlaying || jam.trackId || !queuedSong) return;

    const recoveryKey = `${jam.version}:${queuedSong.id}`;
    if (recoveringJamQueueRef.current === recoveryKey) return;
    recoveringJamQueueRef.current = recoveryKey;

    startJamTrackLocally(queuedSong.track);
    void (async () => {
      try {
        await api(`/api/jams/${jam.id}/queue/${queuedSong.id}`, { method: 'DELETE' });
        const snapshot = await api<JamSnapshot>(`/api/jams/${jam.id}/state`, {
          method: 'POST',
          body: {
            trackId: queuedSong.trackId,
            positionMs: 0,
            isPlaying: true,
            expectedVersion: jam.version,
          },
        });
        setJam(snapshot);
      } catch {
        try {
          const snapshot = await api<JamSnapshot>(`/api/jams/${jam.id}`);
          setJam(snapshot);
        } catch {
          // Keep the recovery action available if the room cannot be refreshed.
          recoveringJamQueueRef.current = null;
        }
      }
    })();
  }, [isHost, jam, api, startJamTrackLocally]);
