/* eslint-disable */
// @ts-nocheck
  const handleSendText = async () => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setSending(true);
    try {
      const msg = await api<ChatMessageItem>(`/api/conversations/${conversationId}/messages`, {
        method: 'POST',
        body: { kind: 'text', body: trimmed },
      });

      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      setText('');
      setTimeout(() => scrollToBottom(), 50);
    } catch {
      // ignore
    } finally {
      setSending(false);
    }
  };
