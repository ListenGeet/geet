/* eslint-disable */
// @ts-nocheck
  const openGate = useCallback((reason: GateReason) => {
    setGateReason(reason);
    setGateOpen(true);
  }, []);
