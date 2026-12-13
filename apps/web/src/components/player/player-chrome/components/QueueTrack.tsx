/* eslint-disable */
// @ts-nocheck
function QueueTrack({
  track,
  active = false,
  onClick,
}: {
  track: Track;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button className={`queue-track ${active ? 'queue-track-active' : ''}`} onClick={onClick}>
      <Cover track={track} />
      <span>
        <strong>{track.title}</strong>
        <small>{track.artist}</small>
      </span>
      {active ? <Equalizer size={14} /> : null}
    </button>
  );
}
