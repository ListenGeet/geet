/* eslint-disable */
// @ts-nocheck
  const startJamTrackLocally = (track: Track) => {
    if (player.track?.id === track.id) {
      if (!player.isPlaying) void player.toggle();
      return;
    }

    syncingTrackRef.current = track.id;
    void player.playTrack(track, [track], 'Jam').finally(() => {
      if (syncingTrackRef.current === track.id) {
        syncingTrackRef.current = null;
        setJam((current) => (current ? { ...current } : current));
      }
    });
  };
