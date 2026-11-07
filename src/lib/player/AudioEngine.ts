export type AudioEngineHandlers = {
  onTime: () => void;
  onMetadata: () => void;
  onEnded: () => void;
  onError: () => void;
  onPlay: () => void;
  onPause: () => void;
  onWaiting: () => void;
  onPlaying: () => void;
  onCanPlay: () => void;
};

export class AudioEngine {
  readonly audio: HTMLAudioElement;
  readonly preload: HTMLAudioElement;

  constructor(handlers: AudioEngineHandlers) {
    this.audio = this.createAudio();
    this.preload = this.createAudio();
    this.audio.addEventListener('timeupdate', handlers.onTime);
    this.audio.addEventListener('loadedmetadata', handlers.onMetadata);
    this.audio.addEventListener('ended', handlers.onEnded);
    this.audio.addEventListener('error', handlers.onError);
    this.audio.addEventListener('play', handlers.onPlay);
    this.audio.addEventListener('pause', handlers.onPause);
    this.audio.addEventListener('waiting', handlers.onWaiting);
    this.audio.addEventListener('playing', handlers.onPlaying);
    this.audio.addEventListener('canplay', handlers.onCanPlay);
  }

  destroy() {
    this.audio.pause();
    this.audio.src = '';
    this.preload.src = '';
  }

  private createAudio() {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.crossOrigin = 'anonymous';
    return audio;
  }
}
