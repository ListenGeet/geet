import { useEffect } from 'react';
import type { Track } from '../types';

type MediaSessionArgs = {
  current: Track | null;
  playing: boolean;
  duration: number;
  position: number;
  getAudio: () => HTMLAudioElement | null;
  previous: () => void;
  next: () => void;
  seek: (position: number) => void;
};

export function useMediaSession({
  current,
  playing,
  duration,
  position,
  getAudio,
  previous,
  next,
  seek,
}: MediaSessionArgs) {
  const positionBucket = Math.floor(position / 5);
  useEffect(() => {
    if (!('mediaSession' in navigator) || !current) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.title,
      artist: current.artist,
      album: current.album,
      artwork: current.cover_path
        ? [{ src: `${location.origin}/api/cover/${current.id}`, sizes: '400x400', type: 'image/jpeg' }]
        : [],
    });
  }, [current]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const mediaSession = navigator.mediaSession;
    const set = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        mediaSession.setActionHandler(action, handler);
      } catch {}
    };
    set('play', () => getAudio()?.play());
    set('pause', () => getAudio()?.pause());
    set('previoustrack', previous);
    set('nexttrack', next);
    set('seekto', (details) => {
      if (details.seekTime != null) seek(details.seekTime);
    });
    set('seekbackward', () => seek(Math.max(0, (getAudio()?.currentTime ?? 0) - 10)));
    set('seekforward', () => seek((getAudio()?.currentTime ?? 0) + 10));
  }, [getAudio, next, previous, seek]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
    if (duration && Number.isFinite(duration)) {
      try {
        navigator.mediaSession.setPositionState({
          duration,
          position: Math.min(position, duration),
          playbackRate: 1,
        });
      } catch {}
    }
  }, [duration, playing, position, positionBucket]);
}
