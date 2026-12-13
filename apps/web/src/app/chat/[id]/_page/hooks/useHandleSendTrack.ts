/* eslint-disable */
// @ts-nocheck
  const handleSendTrack = async (track: { id: string; title: string; artist: string }) => {
    try {
      const msg = await api<ChatMessageItem>(`/api/conversations/${conversationId}/messages`, {
        method: 'POST',
        body: { kind: 'track', trackId: track.id },
      });
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      setTrackPickerOpen(false);
      setTimeout(() => scrollToBottom(), 50);
    } catch {
      // ignore
    }
  };
