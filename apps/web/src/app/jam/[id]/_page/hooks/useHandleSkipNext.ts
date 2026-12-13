/* eslint-disable */
// @ts-nocheck
  const handleSkipNext = async () => {
    if (!canControl || !jam) return;
    if (jam.queue.length > 0) {
      const nextSong = jam.queue[0];
      if (!nextSong) return;
      startJamTrackLocally(nextSong.track);
      try {
        await api(`/api/jams/${jamId}/queue/${nextSong.id}`, { method: 'DELETE' });
        const res = await api<JamSnapshot>(`/api/jams/${jamId}/state`, {
          method: 'POST',
          body: {
            trackId: nextSong.trackId,
            positionMs: 0,
            isPlaying: true,
            expectedVersion: jam.version,
          },
        });
        setJam(res);
      } catch {
        void loadJam();
      }
    }
  };
