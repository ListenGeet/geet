import TrackPlayer, { Event } from 'react-native-track-player';
import * as engine from './engine';

/** Headless playback service: lock screen, notification and headphone buttons route to the engine. */
export async function PlaybackService(): Promise<void> {
  TrackPlayer.addEventListener(Event.RemotePlay, () => void engine.resume());
  TrackPlayer.addEventListener(Event.RemotePause, () => void engine.pause());
  TrackPlayer.addEventListener(Event.RemoteStop, () => void engine.pause());
  TrackPlayer.addEventListener(Event.RemoteNext, () => void engine.next());
  TrackPlayer.addEventListener(Event.RemotePrevious, () => void engine.previous());
  TrackPlayer.addEventListener(
    Event.RemoteSeek,
    ({ position }) => void engine.seek(position * 1000),
  );
  TrackPlayer.addEventListener(
    Event.RemoteDuck,
    ({ paused, permanent }) => void engine.onDuck(paused, permanent),
  );
}
