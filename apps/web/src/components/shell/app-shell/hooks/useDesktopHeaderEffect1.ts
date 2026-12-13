/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      const current = playerRef.current;
      if (window.innerWidth < 1024) return;
      if (
        event.target instanceof HTMLElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)
      )
        return;
      if (event.key === '/' && search.current) {
        event.preventDefault();
        search.current.focus();
      }
      if (event.key === '?') {
        event.preventDefault();
        setShortcutOpen(true);
      }
      if (event.code === 'Space') {
        event.preventDefault();
        void current.toggle();
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (event.shiftKey) void current.next();
        else current.seek(current.currentTime + 5);
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        if (event.shiftKey) void current.previous();
        else current.seek(current.currentTime - 5);
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        current.setVolume(current.volume + 0.05);
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        current.setVolume(current.volume - 0.05);
      }
      if (event.key.toLowerCase() === 'm') current.setVolume(current.muted ? 1 : 0);
      if (event.key.toLowerCase() === 'l' && !current.isSignedIn) current.openGate('favourite');
      if (event.key.toLowerCase() === 'q') {
        if (current.isSignedIn) current.showQueue(true);
        else current.openGate('playlist');
      }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, []);
