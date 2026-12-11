import { View } from 'react-native';
import type { Track } from '@/api';
import { usePlayerActions } from '@/player/actions';
import { usePlayerStore } from '@/player/store';
import { TrackRow } from './TrackRow';
import { useTrackMenu } from './TrackMenu';

/** A list of track rows that plays in its own context. `ranked` shows 1..n (Popular this week). */
export function TrackRows({
  tracks,
  source,
  ranked,
  playlistId,
}: {
  tracks: Track[];
  source: string;
  ranked?: boolean;
  playlistId?: string;
}) {
  const { playTrack } = usePlayerActions();
  const currentId = usePlayerStore((s) => s.queue.current?.id ?? null);
  const playing = usePlayerStore((s) => s.playing);
  const openMenu = useTrackMenu((s) => s.open);
  return (
    <View>
      {tracks.map((track, i) => (
        <TrackRow
          key={track.id}
          track={track}
          index={ranked ? i + 1 : undefined}
          current={currentId === track.id}
          playing={playing}
          onPress={() => playTrack(track, tracks, source)}
          onMore={() => openMenu(track, playlistId)}
        />
      ))}
    </View>
  );
}
