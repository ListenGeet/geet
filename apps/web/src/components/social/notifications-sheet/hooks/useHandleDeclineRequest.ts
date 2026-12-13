/* eslint-disable */
// @ts-nocheck
  const handleDeclineRequest = async (friendshipId: string) => {
    try {
      await api(`/api/friends/requests/${friendshipId}`, {
        method: 'PATCH',
        body: { action: 'decline' },
      });
      await fetchNotifications();
    } catch {
      // ignore
    }
  };
