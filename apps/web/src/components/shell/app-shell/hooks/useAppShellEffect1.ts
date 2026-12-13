/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status !== 'ready' || adminPage) return;
    void api<{ unreadCount: number }>('/api/notifications')
      .then((d) => setUnreadNotifications(d.unreadCount ?? 0))
      .catch(() => undefined);
  }, [adminPage, status, api]);
