/**
 * Pure decisions for jam transport presses and end-of-song, ported from the handlers in
 * apps/web/src/app/jam/[id]/page.tsx so they can be unit tested. The bridge executes the plan.
 */
import type { JamSnapshot } from '@/shared/social';
import type { JamIntent } from '@/player/engineTypes';
import { canControl } from './state';

export interface ControlContext {
  myId: string | null | undefined;
  localPlaying: boolean;
  localTrackId: string | null | undefined;
  localPositionMs: number;
}

export type ControlPlan =
  | { kind: 'blocked' }
  | { kind: 'toast'; key: 'jam.addSongFirst' }
  | { kind: 'noop' }
  /** The room is playing but this device is not: join the room's playback locally (anyone may). */
  | { kind: 'resumeLocal' }
  /** Skip to the first queued song (host or everyone-mode member). */
  | { kind: 'advance' }
  | {
      kind: 'post';
      body: { trackId?: string; positionMs: number; isPlaying: boolean };
      /** Apply to this device immediately, before the room echo, so the button feels instant. */
      local: 'play' | 'pause' | 'seek' | null;
    };

export function planControl(
  intent: JamIntent,
  jam: JamSnapshot,
  ctx: ControlContext,
  seekMs?: number,
): ControlPlan {
  const mayControl = canControl(jam, ctx.myId);
  const queued = jam.queue[0];

  if (intent === 'next') {
    if (!mayControl) return { kind: 'blocked' };
    return queued ? { kind: 'advance' } : { kind: 'noop' };
  }
  if (intent === 'previous') {
    if (!mayControl) return { kind: 'blocked' };
    if (!jam.trackId) return { kind: 'noop' };
    return {
      kind: 'post',
      body: { trackId: jam.trackId, positionMs: 0, isPlaying: jam.isPlaying },
      local: 'seek',
    };
  }
  if (intent === 'seek') {
    if (!mayControl) return { kind: 'blocked' };
    if (!jam.trackId) return { kind: 'noop' };
    return {
      kind: 'post',
      body: {
        trackId: jam.trackId,
        positionMs: Math.max(0, Math.round(seekMs ?? 0)),
        isPlaying: jam.isPlaying,
      },
      local: 'seek',
    };
  }

  // play / pause / toggle
  const recovering = jam.isPlaying && !jam.trackId && !!queued;
  const resumingLocally = jam.isPlaying && !ctx.localPlaying && intent !== 'pause';
  if (!mayControl && !resumingLocally) return { kind: 'blocked' };
  if (resumingLocally) return { kind: 'resumeLocal' };

  const nextIsPlaying =
    intent === 'play' ? true : intent === 'pause' ? false : recovering || !jam.isPlaying;
  if (nextIsPlaying === jam.isPlaying && !recovering) return { kind: 'noop' };
  const trackId = jam.trackId ?? queued?.trackId;
  if (nextIsPlaying && !trackId) return { kind: 'toast', key: 'jam.addSongFirst' };
  if (nextIsPlaying && !jam.trackId && queued) return { kind: 'advance' };
  return {
    kind: 'post',
    body: {
      trackId,
      positionMs: trackId === jam.trackId ? Math.round(ctx.localPositionMs) : 0,
      isPlaying: nextIsPlaying,
    },
    local: nextIsPlaying ? 'play' : 'pause',
  };
}

export type EndedPlan =
  | { kind: 'ignore' }
  | { kind: 'advance' }
  /** Nothing queued: park the room at the end of the song, paused. */
  | { kind: 'stop'; positionMs: number }
  /** Everyone-mode member: wait a beat, advance only if the room has not moved on (version guard). */
  | { kind: 'wait'; thenAdvance: boolean; positionMs: number };

export function planEnded(
  jam: JamSnapshot,
  myId: string | null | undefined,
  endedTrackId: string | null | undefined,
  durationMs: number,
): EndedPlan {
  if (!jam.isPlaying || !jam.trackId || jam.trackId !== endedTrackId) return { kind: 'ignore' };
  const positionMs = Math.max(0, Math.round(durationMs));
  const hasNext = jam.queue.length > 0;
  if (jam.hostId === myId) return hasNext ? { kind: 'advance' } : { kind: 'stop', positionMs };
  if (jam.controls === 'everyone') return { kind: 'wait', thenAdvance: hasNext, positionMs };
  return { kind: 'ignore' };
}

/** 1.5 s plus up to 1 s of jitter so two members do not both advance at the same instant. */
export const everyoneAdvanceDelayMs = (random: () => number = Math.random): number =>
  1500 + Math.floor(random() * 1000);
