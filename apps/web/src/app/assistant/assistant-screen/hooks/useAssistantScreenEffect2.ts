/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status === 'ready' && historyKey) {
      try {
        localStorage.setItem(historyKey, JSON.stringify(messages.slice(-20)));
      } catch {
        /* storage may be unavailable */
      }
    }
    bottom.current?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'end',
    });
  }, [busy, historyKey, messages, status]);
