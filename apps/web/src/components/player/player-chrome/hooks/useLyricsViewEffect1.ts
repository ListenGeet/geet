/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (Date.now() < manualUntil.current) return;
    activeLineRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
  }, [activeLine]);
