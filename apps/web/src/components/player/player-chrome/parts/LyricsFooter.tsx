/* eslint-disable */
// @ts-nocheck
      <footer className="lyrics-footer">
        <button
          className="lyrics-play"
          aria-label={player.isPlaying ? 'Pause' : 'Play'}
          onClick={() => void player.toggle()}
        >
          <Icon icon={player.isPlaying ? Pause : Play} size={20} />
        </button>
        <div className="lyrics-scrub">
          <span>{timeLabel(player.currentTime)}</span>
          <input
            type="range"
            aria-label="Seek through song"
            min="0"
            max={seekMax || 40}
            step="0.1"
            value={Math.min(player.currentTime, seekMax || 40)}
            style={fillStyle(player.currentTime, seekMax || 40)}
            onChange={(event) => player.seek(Number(event.target.value))}
          />
          <span>{timeLabel(seekMax || 40)}</span>
        </div>
        {player.lyrics?.source ? (
          <small>
            {player.lyrics.source === 'lrclib'
              ? 'Lyrics from LRCLIB via LyricsLIB.'
              : player.lyrics.source === 'lyrics_ovh'
                ? 'Lyrics from Lyrics.ovh.'
                : 'Lyrics added by the uploader.'}
          </small>
        ) : null}
      </footer>
