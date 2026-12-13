/* eslint-disable */
// @ts-nocheck
  const savePushPreferences = async (next: typeof pushPrefs) => {
    setPushPrefs(next);
    if (!pushEnabled) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      const keys = sub && subscriptionKeys(sub);
      if (sub && keys) {
        await api('/api/push/subscribe', {
          method: 'POST',
          body: { endpoint: sub.endpoint, keys, prefs: next },
        });
        setMessage('Notification settings saved.');
      }
    } catch {
      setMessage('Could not save notification settings.');
    }
  };
