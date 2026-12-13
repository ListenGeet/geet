/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (!player.fullOpen && !player.queueOpen) return;
    const close = (event: KeyboardEvent) =>
      event.key === 'Escape' && (player.showFull(false), player.showQueue(false));
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [player]);
