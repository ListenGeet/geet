/* eslint-disable */
// @ts-nocheck
function Transport({ size = 'normal' }: { size?: 'normal' | 'large' }) {
  const player = usePlayer();
  return (
    <div className={`transport ${size === 'large' ? 'transport-large' : ''}`}>
      <button
        className={`btn-icon ${player.shuffle ? 'is-on' : ''}`}
        aria-label="Shuffle"
        aria-pressed={player.shuffle}
        onClick={player.setShuffle}
      >
        <Icon icon={Shuffle} />
      </button>
      {size === 'large' && (
        <button
          className="btn-icon"
          aria-label="Back 10 seconds"
          onClick={() => player.seek(Math.max(0, player.currentTime - 10))}
        >
          <Skip10 direction="back" />
        </button>
      )}
      <button className="btn-icon" aria-label="Previous" onClick={() => void player.previous()}>
        <Icon icon={SkipBack} />
      </button>
      <button
        className={`play-control ${size === 'large' ? 'play-control-large' : ''}`}
        aria-label={player.isPlaying ? 'Pause' : 'Play'}
        onClick={() => void player.toggle()}
      >
        {player.isLoading ? (
          <Equalizer size={24} />
        ) : (
          <Icon icon={player.isPlaying ? Pause : Play} size={size === 'large' ? 30 : 22} />
        )}
      </button>
      <button className="btn-icon" aria-label="Next" onClick={() => void player.next()}>
        <Icon icon={SkipForward} />
      </button>
      {size === 'large' && (
        <button
          className="btn-icon"
          aria-label="Forward 10 seconds"
          onClick={() => player.seek(player.currentTime + 10)}
        >
          <Skip10 direction="forward" />
        </button>
      )}
      <button
        className={`btn-icon ${player.repeat !== 'off' ? 'is-on' : ''}`}
        aria-label={`Repeat ${player.repeat}`}
        aria-pressed={player.repeat !== 'off'}
        onClick={player.cycleRepeat}
      >
        <Icon icon={player.repeat === 'one' ? RepeatOnce : Repeat} />
      </button>
    </div>
  );
}
