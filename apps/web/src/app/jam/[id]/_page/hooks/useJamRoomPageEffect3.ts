/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    const engine = syncEngineRef.current;
    if (!clockCalibrated || !engine || !jam) return;
    engine.startDriftCorrection(
      () => engine.computeTargetPositionMs(jam.positionMs, jam.isPlaying, jam.updatedAt) / 1000,
      () => jam.isPlaying,
    );
  }, [clockCalibrated, jam]);
