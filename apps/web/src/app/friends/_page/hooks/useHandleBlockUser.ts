/* eslint-disable */
// @ts-nocheck
  const handleBlockUser = async (targetId: string, name: string) => {
    if (!window.confirm(`Block ${name}? They won't be able to find or message you.`)) return;
    try {
      await api(`/api/blocks/${targetId}`, { method: 'POST' });
      await loadData(true);
    } catch {
      // ignore
    }
  };
