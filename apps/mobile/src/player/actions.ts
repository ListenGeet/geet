import * as engine from './engine';

/** Stable function references; screens call these instead of touching the engine directly. */
export function usePlayerActions() {
  return {
    playTrack: (
      track: Parameters<typeof engine.playTrack>[0],
      list: Parameters<typeof engine.playTrack>[1],
      source: string,
    ) => void engine.playTrack(track, list, source),
    addToQueue: engine.addToQueue,
    playNext: engine.playNextInQueue,
  };
}
