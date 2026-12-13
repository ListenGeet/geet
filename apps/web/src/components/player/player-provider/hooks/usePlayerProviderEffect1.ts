/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    try {
      autoplaySimilarRef.current = localStorage.getItem('lg-autoplay-similar') !== 'false';
    } catch {
      /* storage may be unavailable */
    }
    const update = (event: Event) => {
      autoplaySimilarRef.current = (event as CustomEvent<boolean>).detail;
    };
    window.addEventListener('geet:autoplay-similar', update);
    return () => window.removeEventListener('geet:autoplay-similar', update);
  }, []);
