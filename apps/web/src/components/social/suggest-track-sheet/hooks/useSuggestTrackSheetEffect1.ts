/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status === 'ready' && isOpen) {
      void api<{ friends: FriendItem[] }>('/api/friends')
        .then((data) => setFriends(data.friends ?? []))
        .catch(() => setFriends([]));
    }
  }, [status, isOpen]);
