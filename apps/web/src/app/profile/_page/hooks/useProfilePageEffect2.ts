/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (!me) return;
    try {
      localStorage.setItem('lg-autoplay-similar', String(me.autoplaySimilar));
    } catch {
      /* storage may be unavailable */
    }
    window.dispatchEvent(new CustomEvent('geet:autoplay-similar', { detail: me.autoplaySimilar }));
  }, [me?.autoplaySimilar]);
