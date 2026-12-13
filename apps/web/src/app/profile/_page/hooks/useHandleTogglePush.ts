/* eslint-disable */
// @ts-nocheck
  const handleTogglePush = async (enabled: boolean) => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    if (enabled) {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        try {
          const reg = await navigator.serviceWorker.ready;
          const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
          const sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: vapidKey ? vapidKeyBytes(vapidKey) : undefined,
          });
          const keys = subscriptionKeys(sub);
          if (keys) {
            await api('/api/push/subscribe', {
              method: 'POST',
              body: { endpoint: sub.endpoint, keys, prefs: pushPrefs },
            });
            setPushEnabled(true);
            setMessage('Notifications enabled.');
          }
        } catch {
          setMessage('Could not enable push notifications.');
        }
      } else {
        setMessage('Notification permission was blocked in browser settings.');
      }
    } else {
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          await sub.unsubscribe();
          await api('/api/push/subscribe', {
            method: 'DELETE',
            body: { endpoint: sub.endpoint },
          });
        }
        setPushEnabled(false);
        setMessage('Notifications turned off.');
      } catch {
        // ignore
      }
    }
  };
