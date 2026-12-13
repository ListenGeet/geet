/* eslint-disable */
// @ts-nocheck
  const loadData = async (force = false) => {
    if (status !== 'ready') return;
    try {
      const data = await cachedPageGet<{
        friends: FriendItem[];
        requests: FriendRequestItem[];
        outgoing: FriendRequestItem[];
      }>(api, me?.username ?? 'account', '/api/friends', 30_000, force);
      setFriends(data.friends ?? []);
      setIncomingRequests(data.requests ?? []);
      setOutgoingRequests(data.outgoing ?? []);
      setDataError(false);
      window.dispatchEvent(new Event('geet:refresh-social-unread'));
    } catch {
      setDataError(true);
    } finally {
      setDataLoading(false);
    }
  };
