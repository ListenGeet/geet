/* eslint-disable */
// @ts-nocheck
  const handleBroadcastTyping = () => {
    if (realtimeChannelRef.current) {
      void realtimeChannelRef.current.send({
        type: 'broadcast',
        event: 'typing',
        payload: { senderId: me?.id },
      });
    }
  };
