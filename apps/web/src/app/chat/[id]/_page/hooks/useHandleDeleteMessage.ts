/* eslint-disable */
// @ts-nocheck
  const handleDeleteMessage = async (messageId: string) => {
    if (!window.confirm('Delete message for everyone?')) return;
    try {
      await api(`/api/messages/${messageId}`, { method: 'DELETE' });
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? { ...m, deletedAt: new Date().toISOString(), body: 'Message deleted' }
            : m,
        ),
      );
    } catch {
      // ignore
    }
  };
