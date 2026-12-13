/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    setOnline(navigator.onLine);
    const requestedTab = new URLSearchParams(window.location.search).get('tab');
    if (TABS.includes(requestedTab as Tab)) setTab(requestedTab as Tab);
    const reload = async () => {
      let current = readOffline();
      if (navigator.onLine && current.length) {
        try {
          const result = await api<{ removed: string[] }>(
            `/api/downloads/check?${current.map((item) => `id=${encodeURIComponent(item.id)}`).join('&')}`,
          );
          for (const id of result.removed) await removeOffline(id);
          current = readOffline();
        } catch {
          /* purge on the next online visit */
        }
      }
      setDownloads(current);
      setUsed(await offlineUsage());
    };
    void reload();
    const sync = () => {
      setOnline(navigator.onLine);
      void reload();
    };
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, [api]);
