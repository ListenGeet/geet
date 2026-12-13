/* eslint-disable */
// @ts-nocheck
export function Equalizer({ size = 24, paused = false, label }: EqualizerProps) {
  const bar = Math.max(2, Math.round((size * 3) / 24));
  const style = { '--eq-size': `${size}px`, '--eq-bar': `${bar}px` } as CSSProperties;
  return (
    <span
      className={paused ? 'eq eq-paused' : 'eq'}
      style={style}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-size={size}
    >
      <span />
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}
