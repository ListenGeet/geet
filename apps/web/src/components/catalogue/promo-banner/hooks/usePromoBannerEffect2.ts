/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (promos.length < 2 || paused || hidden || reducedMotion) return;
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % promos.length), 6000);
    return () => window.clearInterval(timer);
  }, [hidden, paused, promos.length, reducedMotion]);
