/* eslint-disable */
// @ts-nocheck
  const handleSeek = async (seconds: number) => {
    if (!canControl || !jam) return;
    player.seek(seconds);

    try {
      const res = await api<JamSnapshot>(`/api/jams/${jamId}/state`, {
        method: 'POST',
        body: {
          trackId: jam.trackId ?? undefined,
          positionMs: Math.round(seconds * 1000),
          isPlaying: jam.isPlaying,
          expectedVersion: jam.version,
        },
      });
      setJam(res);
    } catch {
      void loadJam();
    }
  };
