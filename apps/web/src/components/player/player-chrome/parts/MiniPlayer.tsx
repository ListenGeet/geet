/* eslint-disable */
// @ts-nocheck
      <div className="mini-player" aria-label="Mini player">
        <div
          className="mini-progress"
          style={{ width: `${max ? Math.min(100, (player.currentTime / max) * 100) : 0}%` }}
        />
        <button
          className="mini-main"
          onClick={() => player.showFull(true)}
          aria-label={`Open ${track.title} in full player`}
        >
          <Cover track={track} />
          <span className="mini-copy">
            <strong>{track.title}</strong>
            <span>
              {track.artist}
              {player.isPreview ? ' · Preview' : ''}
            </span>
          </span>
        </button>
        <FavoriteButton track={track} onGuestClick={() => player.openGate('favourite')} />
        <button
          className="play-control mini-play"
          aria-label={player.isPlaying ? 'Pause' : 'Play'}
          onClick={() => void player.toggle()}
        >
          {player.isPlaying ? <Icon icon={Pause} /> : <Icon icon={Play} />}
        </button>
      </div>
