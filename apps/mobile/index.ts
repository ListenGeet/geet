import 'expo-router/entry';
import TrackPlayer from 'react-native-track-player';
import { PlaybackService } from './src/player/service';

// Registers the headless service that handles lock-screen, notification and headphone buttons.
// It runs at startup, before any screen can start playback.
TrackPlayer.registerPlaybackService(() => PlaybackService);
