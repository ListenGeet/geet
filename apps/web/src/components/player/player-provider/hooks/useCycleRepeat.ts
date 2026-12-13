/* eslint-disable */
// @ts-nocheck
  const cycleRepeat = useCallback(() => {
    setRepeat((mode) => {
      const nextMode = mode === 'off' ? 'all' : mode === 'all' ? 'one' : 'off';
      repeatRef.current = nextMode;
      return nextMode;
    });
  }, []);
