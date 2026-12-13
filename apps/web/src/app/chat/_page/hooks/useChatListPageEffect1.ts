/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status === 'ready') {
      void Promise.all([
        loadConversations().catch(() => setConversations([])),
        api<{ friends: FriendItem[] }>('/api/friends')
          .then((d) => setFriends(d.friends ?? []))
          .catch(() => setFriends([])),
      ]).finally(() => setLoading(false));
    } else if (status === 'guest') {
      setLoading(false);
    }
  }, [status, api, loadConversations]);
