/* eslint-disable */
// @ts-nocheck
function ProgressBar({
  currentTime,
  duration,
  isPreview,
  seek,
}: {
  currentTime: number;
  duration: number;
  isPreview: boolean;
  seek: (s: number) => void;
}) {
  const max = isPreview ? 40 : duration || 40;
  return (
    <div className="fullplayer-progress">
      <input
        type="range"
        aria-label="Seek through song"
        min="0"
        max={max}
        step="0.1"
        value={Math.min(currentTime, max)}
        style={fillStyle(currentTime, max)}
        onChange={(event) => seek(Number(event.target.value))}
      />
      <div className="fullplayer-progress-times">
        <span>{timeLabel(currentTime)}</span>
        <span>{timeLabel(max)}</span>
      </div>
    </div>
  );
}
