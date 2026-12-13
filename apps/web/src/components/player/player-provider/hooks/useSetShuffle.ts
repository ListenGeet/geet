/* eslint-disable */
// @ts-nocheck
  const setShuffle = useCallback(() => {
    const enabling = !shuffleRef.current;
    if (enabling) {
      originalQueueRef.current = queueRef.current.slice();
      const current = queueRef.current[indexRef.current];
      const remaining = queueRef.current.slice(indexRef.current + 1);
      for (let i = remaining.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [remaining[i], remaining[j]] = [remaining[j]!, remaining[i]!];
      }
      const shuffled = [
        ...queueRef.current.slice(0, indexRef.current),
        ...(current ? [current] : []),
        ...remaining,
      ];
      queueRef.current = shuffled;
      setQueue(shuffled);
    } else {
      const currentId = currentRef.current?.id;
      const restored = originalQueueRef.current;
      const restoredIndex = Math.max(
        0,
        restored.findIndex((item) => item.id === currentId),
      );
      queueRef.current = restored;
      indexRef.current = restoredIndex;
      setQueue(restored);
      setIndex(restoredIndex);
    }
    shuffleRef.current = enabling;
    setShuffleState(enabling);
  }, []);
