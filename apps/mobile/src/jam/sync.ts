/**
 * Jam sync engine: a faithful port of apps/web/src/lib/jam-sync.ts (docs/07 "Sync design").
 * Pure TypeScript (no React Native imports) so the drift math is unit tested.
 *
 *  1. Clock offset: GET /api/time 3 times on joining and every 5 minutes; the offset is the median
 *     of `serverNow - (t0 + t1) / 2`.
 *  2. Target position: playing = `position_ms + (serverNow - updated_at)`; paused = `position_ms`.
 *  3. Drift check every 5 s while playing:
 *       |drift| > 300 ms        hard seek
 *       80 ms <= |drift| <= 300 nudge playback rate to 1.03 (behind) or 0.97 (ahead) for 3 s, then 1
 *
 * The only difference from the web file: there is no HTMLAudioElement, so the player is reached
 * through `JamPlayerAdapter`, and a pending rate nudge is always reset to 1 on stop and on seek.
 */
import {
  DRIFT_NUDGE_DURATION_MS,
  DRIFT_NUDGE_HIGH_MS,
  DRIFT_NUDGE_LOW_MS,
  DRIFT_RATE_FASTER,
  DRIFT_RATE_SLOWER,
  DRIFT_SEEK_THRESHOLD_MS,
} from '@/shared/social';

export const CLOCK_SAMPLES = 3;
export const CLOCK_RESYNC_MS = 5 * 60 * 1000;
export const DRIFT_CHECK_MS = 5000;

export type DriftAction =
  | { kind: 'none' }
  | { kind: 'seek'; targetMs: number }
  | { kind: 'nudge'; rate: number };

/** One clock sample: how far the server clock is ahead of the midpoint of the round trip. */
export const clockSample = (t0: number, t1: number, serverNow: number): number =>
  serverNow - (t0 + t1) / 2;

/** Same pick as the web file: sort ascending, take index floor(n / 2). Null when there are no samples. */
export function medianOffset(samples: number[]): number | null {
  if (samples.length === 0) return null;
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? null;
}

export function targetPositionMs(
  positionMs: number,
  isPlaying: boolean,
  updatedAtIso: string,
  serverNowMs: number,
): number {
  if (!isPlaying) return positionMs;
  const updatedAt = new Date(updatedAtIso).getTime();
  if (Number.isNaN(updatedAt)) return positionMs;
  return positionMs + Math.max(0, serverNowMs - updatedAt);
}

/** `currentMs` is what this device is playing; `targetMs` is where the room is. */
export function decideDrift(currentMs: number, targetMs: number): DriftAction {
  const diff = targetMs - currentMs;
  const abs = Math.abs(diff);
  if (abs > DRIFT_SEEK_THRESHOLD_MS) return { kind: 'seek', targetMs };
  if (abs >= DRIFT_NUDGE_LOW_MS && abs <= DRIFT_NUDGE_HIGH_MS)
    return { kind: 'nudge', rate: diff > 0 ? DRIFT_RATE_FASTER : DRIFT_RATE_SLOWER };
  return { kind: 'none' };
}

export interface JamPlayerAdapter {
  /** Position of the song this device is playing, in ms. */
  getPositionMs: () => number;
  /** True while this device is actually playing (not paused, not buffering a restart). */
  isPlayingLocally: () => boolean;
  setRate: (rate: number) => void | Promise<void>;
  seekToMs: (ms: number) => void | Promise<void>;
}

export interface SyncTimers {
  setInterval: (fn: () => void, ms: number) => unknown;
  clearInterval: (id: unknown) => void;
  setTimeout: (fn: () => void, ms: number) => unknown;
  clearTimeout: (id: unknown) => void;
  now: () => number;
}

const realTimers: SyncTimers = {
  setInterval: (fn, ms) => setInterval(fn, ms),
  clearInterval: (id) => clearInterval(id as ReturnType<typeof setInterval>),
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
  now: () => Date.now(),
};

export class JamSyncEngine {
  private clockOffsetMs = 0;
  private offsetTimer: unknown = null;
  private driftTimer: unknown = null;
  private nudgeTimer: unknown = null;
  private stopped = true;

  constructor(
    private readonly fetchTime: () => Promise<number>,
    private readonly player: JamPlayerAdapter,
    private readonly timers: SyncTimers = realTimers,
  ) {}

  /** Calibrates the clock, then re-calibrates every 5 minutes until `stop()`. */
  async start(): Promise<void> {
    this.stopped = false;
    await this.syncClockOffset();
    if (this.stopped) return;
    this.offsetTimer = this.timers.setInterval(() => void this.syncClockOffset(), CLOCK_RESYNC_MS);
  }

  stop(): void {
    this.stopped = true;
    if (this.offsetTimer !== null) this.timers.clearInterval(this.offsetTimer);
    if (this.driftTimer !== null) this.timers.clearInterval(this.driftTimer);
    this.offsetTimer = null;
    this.driftTimer = null;
    this.clearNudge();
  }

  async syncClockOffset(): Promise<number> {
    const samples: number[] = [];
    for (let i = 0; i < CLOCK_SAMPLES; i++) {
      const t0 = this.timers.now();
      try {
        const serverNow = await this.fetchTime();
        samples.push(clockSample(t0, this.timers.now(), serverNow));
      } catch {
        /* a network hiccup loses one sample, not the calibration */
      }
    }
    const median = medianOffset(samples);
    if (median !== null) this.clockOffsetMs = median;
    return this.clockOffsetMs;
  }

  get offsetMs(): number {
    return this.clockOffsetMs;
  }

  getServerNow(): number {
    return this.timers.now() + this.clockOffsetMs;
  }

  computeTargetPositionMs(positionMs: number, isPlaying: boolean, updatedAtIso: string): number {
    return targetPositionMs(positionMs, isPlaying, updatedAtIso, this.getServerNow());
  }

  /** One drift check. Exposed for tests; the interval below calls it every 5 s. */
  checkDrift(getTargetMs: () => number, roomIsPlaying: () => boolean): DriftAction {
    if (!roomIsPlaying() || !this.player.isPlayingLocally()) return { kind: 'none' };
    const action = decideDrift(this.player.getPositionMs(), getTargetMs());
    if (action.kind === 'seek') {
      this.clearNudge();
      void this.player.setRate(1);
      void this.player.seekToMs(action.targetMs);
    } else if (action.kind === 'nudge') {
      void this.player.setRate(action.rate);
      this.clearNudgeTimer();
      this.nudgeTimer = this.timers.setTimeout(() => {
        this.nudgeTimer = null;
        void this.player.setRate(1);
      }, DRIFT_NUDGE_DURATION_MS);
    }
    return action;
  }

  startDriftCorrection(getTargetMs: () => number, roomIsPlaying: () => boolean): void {
    if (this.driftTimer !== null) this.timers.clearInterval(this.driftTimer);
    this.driftTimer = this.timers.setInterval(
      () => void this.checkDrift(getTargetMs, roomIsPlaying),
      DRIFT_CHECK_MS,
    );
  }

  private clearNudgeTimer(): void {
    if (this.nudgeTimer !== null) this.timers.clearTimeout(this.nudgeTimer);
    this.nudgeTimer = null;
  }

  /** Cancels a pending nudge and puts the rate back to 1 so a stale 1.03 can never stick. */
  private clearNudge(): void {
    if (this.nudgeTimer === null) return;
    this.clearNudgeTimer();
    void this.player.setRate(1);
  }
}
