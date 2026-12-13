/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status !== 'ready' || adminPage) return;
    const refreshSocialUnread = () => {
      void Promise.all([
        api<{ items: { unreadCount: number }[] }>('/api/conversations'),
        api<{ requests: unknown[] }>('/api/friends'),
      ])
        .then(([conversations, friends]) => {
          const messages = conversations.items.reduce((sum, item) => sum + item.unreadCount, 0);
          setUnreadSocial(messages + friends.requests.length);
        })
        .catch(() => undefined);
    };
    const refresh = () => refreshSocialUnread();
    refreshSocialUnread();
    window.addEventListener('geet:refresh-social-unread', refresh);
    return () => window.removeEventListener('geet:refresh-social-unread', refresh);
  }, [adminPage, status, api]);
