/* eslint-disable */
// @ts-nocheck
      <div className="desktop-player">
        <div className="desktop-track">
          <button className="desktop-track-open" onClick={() => player.showFull(true)}>
            <Cover track={track} size={56} />
            <span>
              <strong>{track.title}</strong>
              <small>{track.artist}</small>
            </span>
          </button>
          <FavoriteButton track={track} onGuestClick={() => player.openGate('favourite')} />
          <button
            className="btn-icon"
            aria-label="Add to playlist"
            onClick={() => void openPlaylists()}
          >
            <Icon icon={PlusCircle} />
          </button>
        </div>
        <div className="desktop-controls">
          <Transport />
          <div className="desktop-scrub">
            <span>{timeLabel(player.currentTime)}</span>
            <input
              aria-label="Seek"
              type="range"
              min={0}
              max={max || 40}
              step={0.1}
              value={Math.min(player.currentTime, max || 40)}
              onChange={(event) => player.seek(Number(event.target.value))}
            />
            <span>{player.isPreview ? '0:40' : timeLabel(max)}</span>
          </div>
        </div>
        <div className="desktop-actions">
          {me?.showLyrics !== false ? (
            <button
              className="btn-icon"
              aria-label="Lyrics"
              onClick={() => void player.showLyrics()}
            >
              <Icon icon={MicrophoneStage} />
            </button>
          ) : null}
          <button className="btn-icon" aria-label="Queue" onClick={() => player.showQueue(true)}>
            <Icon icon={Queue} />
          </button>
          <button
            className="btn-icon"
            type="button"
            aria-label="Start a jam"
            title="Start a jam with this song"
            disabled={jamStarting}
            onClick={() => void startJam()}
          >
            <Icon icon={UsersThree} />
          </button>
          <button
            className="btn-icon desktop-download-button"
            aria-label={
              readOffline().some((item) => item.id === track.id) ? 'Download saved' : 'Download'
            }
            onClick={() => void downloadTrack()}
          >
            <Icon icon={DownloadSimple} />
          </button>
          <button
            className="btn-icon desktop-volume-button"
            aria-label={player.muted ? 'Unmute' : 'Mute'}
            onClick={() => player.setVolume(player.muted ? 1 : 0)}
          >
            <Icon icon={player.muted ? SpeakerX : SpeakerHigh} />
          </button>
          <input
            className="volume-range"
            aria-label="Volume"
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={player.volume}
            onChange={(event) => player.setVolume(Number(event.target.value))}
          />
          <button
            className="btn-icon"
            aria-label="Expand player"
            onClick={() => player.showFull(true)}
          >
            <Icon icon={ArrowsOut} />
          </button>
        </div>
      </div>
