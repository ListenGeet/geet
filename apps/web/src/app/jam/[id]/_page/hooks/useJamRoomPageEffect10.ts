/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (inviteSheetOpen && status === 'ready') {
      void api<{ friends: FriendItem[] }>('/api/friends')
        .then((d) => setFriends(d.friends ?? []))
        .catch(() => setFriends([]));
    }
  }, [inviteSheetOpen, status, api]);
