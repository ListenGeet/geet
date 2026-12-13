/* eslint-disable */
// @ts-nocheck
  const handleRespond = async (id: string, action: 'accept' | 'decline' | 'cancel') => {
    try {
      await api(`/api/friends/requests/${id}`, {
        method: 'PATCH',
        body: { action },
      });
      await loadData(true);
    } catch {
      // ignore
    }
  };
