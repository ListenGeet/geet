/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status !== 'ready') return;

    void api<{
      canUpload: boolean;
      items: { id: string; title: string; status: string; error: string | null }[];
    }>('/api/uploads')
      .then((result) => {
        setCanUpload(result.canUpload);
        setUploadRows(result.items);
      })
      .catch(() => setCanUpload(false));

    void loadDevices();
    void loadBlocked();

    void api<{
      subscribed: boolean;
      prefs: typeof pushPrefs | null;
    }>('/api/push/subscribe')
      .then((result) => {
        setPushEnabled(result.subscribed);
        if (result.prefs) setPushPrefs(result.prefs);
      })
      .catch(() => undefined);

    // Check the browser still has the subscription held by the API.
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window) {
      void navigator.serviceWorker.ready.then(async (reg) => {
        const sub = await reg.pushManager.getSubscription();
        if (!sub) setPushEnabled(false);
      });
    }
  }, [api, status]);
