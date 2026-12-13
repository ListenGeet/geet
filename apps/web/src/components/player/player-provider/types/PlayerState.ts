/* eslint-disable */
// @ts-nocheck
interface PlayerState {
  track: Track | null;
  queue: Track[];
  index: number;
  isPlaying: boolean;
  isLoading: boolean;
  isPreview: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  gateOpen: boolean;
  isSignedIn: boolean;
  fullOpen: boolean;
  queueOpen: boolean;
  lyricsOpen: boolean;
  lyrics: Lyrics | null;
  lyricsLoading: boolean;
  loadLyrics: () => Promise<Lyrics | null>;
  source: PlaybackSource;
  playTrack: (track: Track, list?: Track[], source?: PlaybackSource) => Promise<void>;
  toggle: () => Promise<void>;
  next: () => Promise<void>;
  previous: () => Promise<void>;
  seek: (seconds: number) => void;
  setVolume: (value: number) => void;
  setShuffle: () => void;
  cycleRepeat: () => void;
  showFull: (show?: boolean) => void;
  showQueue: (show?: boolean) => void;
  showLyrics: () => Promise<void>;
  closeGate: () => void;
  openGate: (reason: GateReason) => void;
  hideLyrics: () => void;
}
