/* eslint-disable */
// @ts-nocheck
  const handleTogglePlay = async () => {
    if (!jam) return;

    const queuedSong = jam.queue[0];
    const isRecoveringQueuedTrack = jam.isPlaying && !jam.trackId && Boolean(queuedSong);
    const isResumingLocally = jam.isPlaying && localNeedsPlayback;

    if (!canControl && !isResumingLocally) {
      window.dispatchEvent(
        new CustomEvent('geet:toast', {
          detail: 'Only the host can change songs. Leave the jam to play your own.',
        }),
      );
      return;
    }

    const trackId = jam.trackId ?? queuedSong?.trackId ?? undefined;
    const track =
      jam.currentTrack?.id === trackId
        ? jam.currentTrack
        : queuedSong && queuedSong.trackId === trackId
          ? queuedSong.track
          : null;

    if (isResumingLocally) {
      if (track && !player.isLoading) startJamTrackLocally(track);
      return;
    }

    const nextIsPlaying = isRecoveringQueuedTrack || !jam.isPlaying;
    if (nextIsPlaying && !trackId) {
      window.dispatchEvent(
        new CustomEvent('geet:toast', { detail: 'Add a song to the jam before pressing play.' }),
      );
      return;
    }

    if (nextIsPlaying && !jam.trackId && queuedSong) {
      await handleSkipNext();
      return;
    }

    if (nextIsPlaying && track) {
      startJamTrackLocally(track);
    } else if (!nextIsPlaying && player.track?.id === jam.trackId && player.isPlaying) {
      void player.toggle();
    }

    try {
      const res = await api<JamSnapshot>(`/api/jams/${jamId}/state`, {
        method: 'POST',
        body: {
          trackId,
          positionMs: trackId === jam.trackId ? Math.round(player.currentTime * 1000) : 0,
          isPlaying: nextIsPlaying,
          expectedVersion: jam.version,
        },
      });
      setJam(res);
    } catch {
      // re-sync snapshot
      void loadJam();
    }
  };
