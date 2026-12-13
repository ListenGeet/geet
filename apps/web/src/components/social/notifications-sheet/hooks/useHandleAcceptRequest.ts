/* eslint-disable */
// @ts-nocheck
  const handleAcceptRequest = async (friendshipId: string) => {
    try {
      await api(`/api/friends/requests/${friendshipId}`, {
        method: 'PATCH',
        body: { action: 'accept' },
      });
      await fetchNotifications();
    } catch {
      // ignore
    }
  };
