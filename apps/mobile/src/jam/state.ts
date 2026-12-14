/**
 * Pure jam-room state rules (docs/07, apps/web/src/app/jam/[id]/page.tsx).
 * Realtime `postgres_changes` deliver raw table rows (snake_case), so rows are mapped here
 * before they touch the camelCase `JamSnapshot` the API returns.
 */
import { JAM_CODE_ALPHABET, type JamQueueItem, type JamSnapshot } from '@/shared/social';

/** The `jams` table row as Realtime sends it (supabase/migrations/0005_social.sql). */
export interface JamRow {
  id?: string;
  code?: string;
  host_id: string;
  controls: 'host' | 'everyone';
  track_id: string | null;
  position_ms: number;
  is_playing: boolean;
  version: number;
  updated_at: string;
  ended_at?: string | null;
}

export const isHost = (
  jam: Pick<JamSnapshot, 'hostId'>,
  myId: string | null | undefined,
): boolean => !!myId && jam.hostId === myId;

/** Host always; everyone when the host switched the room to "everyone controls playback". */
export const canControl = (
  jam: Pick<JamSnapshot, 'hostId' | 'controls'>,
  myId: string | null | undefined,
): boolean => isHost(jam, myId) || jam.controls === 'everyone';

/**
 * Applies a Realtime row to the snapshot. Returns `'ended'` when the host ended the jam, the
 * same snapshot when the row is older than what we already have (out-of-order delivery), or the
 * merged snapshot. The queue and members come from `loadJam()`, not from this row.
 */
export function applyJamRow(prev: JamSnapshot, row: JamRow): JamSnapshot | 'ended' {
  if (row.ended_at) return 'ended';
  if (typeof row.version === 'number' && row.version < prev.version) return prev;
  return {
    ...prev,
    trackId: row.track_id,
    positionMs: row.position_ms,
    isPlaying: row.is_playing,
    version: row.version,
    controls: row.controls,
    hostId: row.host_id,
    updatedAt: row.updated_at,
    // The cached track card is only valid for the track it was loaded for.
    currentTrack: row.track_id && prev.currentTrack?.id === row.track_id ? prev.currentTrack : null,
  };
}

/** Whether a snapshot we hold is newer than one that just came back (own POST vs Realtime echo). */
export const isNewerSnapshot = (a: Pick<JamSnapshot, 'version'>, b: Pick<JamSnapshot, 'version'>) =>
  a.version >= b.version;

/** Room is playing but has no current song yet and a queue to start from (web "recovery"). */
export const needsQueueStart = (jam: JamSnapshot): boolean =>
  jam.isPlaying && !jam.trackId && jam.queue.length > 0;

export const nextQueueItem = (jam: Pick<JamSnapshot, 'queue'>): JamQueueItem | null =>
  jam.queue[0] ?? null;

/** Load the room's song locally when we are not on it yet. */
export const needsLocalLoad = (
  jam: Pick<JamSnapshot, 'trackId'>,
  localTrackId: string | null | undefined,
): boolean => !!jam.trackId && jam.trackId !== localTrackId;

export type JamTransportIntent = 'toggle' | 'next' | 'previous' | 'seek';

/** What a transport press does for this person (docs/07 "Jam strip and mini player"). */
export function transportDecision(
  jam: Pick<JamSnapshot, 'hostId' | 'controls'>,
  myId: string | null | undefined,
): 'apply' | 'blocked' {
  return canControl(jam, myId) ? 'apply' : 'blocked';
}

export const JAM_MEMBER_CAP = 8;

/** The body of POST /api/jams/{id}/state for a play/pause/seek on the current song. */
export function stateBody(
  jam: Pick<JamSnapshot, 'trackId' | 'version'>,
  input: { positionMs: number; isPlaying: boolean; trackId?: string | null },
) {
  return {
    trackId: input.trackId ?? jam.trackId ?? undefined,
    positionMs: Math.max(0, Math.round(input.positionMs)),
    isPlaying: input.isPlaying,
    expectedVersion: jam.version,
  };
}

/** Keeps only characters that can appear in a code (the alphabet leaves out 0, 1, I, L, O) and caps at 6. */
export const cleanCodeInput = (raw: string): string =>
  Array.from(raw.toUpperCase())
    .filter((c) => JAM_CODE_ALPHABET.includes(c))
    .join('')
    .slice(0, 6);
