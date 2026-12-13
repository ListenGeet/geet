/* eslint-disable */
// @ts-nocheck
interface EqualizerProps {
  /** 14 inline, 24 buffering, 40 the sign-in sheet, 48 empty or loading screens (docs/03, docs/05). */
  size?: EqualizerSize;
  /** Stops the animation but keeps the bars visible. */
  paused?: boolean;
  /** Accessible name. Leave out when the surrounding text already says what is happening. */
  label?: string;
}
