/* eslint-disable */
// @ts-nocheck
  const closeGate = useCallback(() => {
    setGateOpen(false);
    gateRef.current = false;
  }, []);
