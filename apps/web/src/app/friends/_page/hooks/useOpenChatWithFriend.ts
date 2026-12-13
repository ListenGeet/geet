/* eslint-disable */
// @ts-nocheck
  const openChatWithFriend = async (friendId: string) => {
    try {
      const conv = await api<{ id: string }>('/api/conversations', {
        method: 'POST',
        body: { withId: friendId },
      });
      router.push(`/chat/${conv.id}`);
    } catch {
      // ignore
    }
  };
