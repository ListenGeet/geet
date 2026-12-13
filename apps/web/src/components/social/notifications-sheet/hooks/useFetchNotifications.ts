/* eslint-disable */
// @ts-nocheck
  const fetchNotifications = async () => {
    if (status !== 'ready') return;
    setNotificationsLoading(true);
    setNotificationsError(false);
    try {
      const data = await api<{ items: NotificationItem[]; unreadCount: number }>(
        '/api/notifications',
      );
      setNotifications(data.items);
      onUnreadChange?.(data.unreadCount);
    } catch {
      setNotificationsError(true);
    } finally {
      setNotificationsLoading(false);
    }
  };
