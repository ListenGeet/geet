/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    let activeRegistration: ServiceWorkerRegistration | null = null;
    let updateListener: (() => void) | null = null;
    const register = () => {
      void navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .then((current) => {
          activeRegistration = current;
          setRegistration(current);
          if (current.waiting && navigator.serviceWorker.controller) setUpdateReady(true);
          updateListener = () => {
            current.installing?.addEventListener('statechange', () => {
              if (current.waiting && navigator.serviceWorker.controller) setUpdateReady(true);
            });
          };
          current.addEventListener('updatefound', updateListener);
        })
        .catch(() => {
          // Not fatal: the app works without offline support.
        });
    };
    const checkForUpdates = window.setInterval(
      () => void activeRegistration?.update(),
      60 * 60 * 1000,
    );
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
    return () => {
      window.clearInterval(checkForUpdates);
      window.removeEventListener('load', register);
      if (activeRegistration && updateListener)
        activeRegistration.removeEventListener('updatefound', updateListener);
    };
  }, []);
