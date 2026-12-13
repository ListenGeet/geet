/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (
      !clockCalibrated ||
      !jam?.trackId ||
      player.track?.id !== jam.trackId ||
      syncingTrackRef.current
    )
      return;
    const engine = syncEngineRef.current;
    if (!engine) return;
    const target =
      engine.computeTargetPositionMs(jam.positionMs, jam.isPlaying, jam.updatedAt) / 1000;
    player.seek(target);
    if (endedJamTrackRef.current === `${jam.version}:${jam.trackId}`) return;
    if (player.isPlaying !== jam.isPlaying) void player.toggle();
  }, [clockCalibrated, jam, player.track?.id, player.isPlaying, player.seek, player.toggle]);
