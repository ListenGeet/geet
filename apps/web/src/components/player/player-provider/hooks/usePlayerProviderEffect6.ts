/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (!track || typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      if (typeof MediaMetadata !== 'undefined') {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: track.title,
          artist: track.artist,
          album: track.album ?? 'Geet',
          artwork: track.coverUrl
            ? [{ src: track.coverUrl, sizes: '600x600', type: 'image/jpeg' }]
            : [],
        });
      }
      navigator.mediaSession.setActionHandler('play', () => void toggle());
      navigator.mediaSession.setActionHandler('pause', () => void toggle());
      navigator.mediaSession.setActionHandler('nexttrack', () => void next());
      navigator.mediaSession.setActionHandler('previoustrack', () => void previous());
      navigator.mediaSession.setActionHandler('seekto', (event) => {
        if (typeof event.seekTime === 'number') seek(event.seekTime);
      });
      navigator.mediaSession.setActionHandler('seekbackward', (event) =>
        seek(Math.max(0, (audioRef.current?.currentTime ?? 0) - (event.seekOffset ?? 5))),
      );
      navigator.mediaSession.setActionHandler('seekforward', (event) =>
        seek((audioRef.current?.currentTime ?? 0) + (event.seekOffset ?? 5)),
      );
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
      if (duration > 0 && navigator.mediaSession.setPositionState) {
        navigator.mediaSession.setPositionState({
          duration,
          playbackRate: 1,
          position: Math.min(currentTime, duration),
        });
      }
    } catch {
      // Unsupported or rejected media-session actions must not interrupt playback.
    }
  }, [currentTime, duration, isPlaying, next, previous, seek, toggle, track]);
