/* eslint-disable */
// @ts-nocheck
  const markAllRead = async () => {
    try {
      await api('/api/notifications/read', { method: 'POST' });
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })),
      );
      onUnreadChange?.(0);
    } catch {
      // ignore
    }
  };
