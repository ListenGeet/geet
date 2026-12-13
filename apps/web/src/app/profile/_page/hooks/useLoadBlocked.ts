/* eslint-disable */
// @ts-nocheck
  const loadBlocked = async () => {
    if (status !== 'ready') return;
    try {
      const data = await api<{ items: UserSummary[] }>('/api/blocks');
      setBlockedUsers(data.items ?? []);
    } catch {
      // ignore
    }
  };
