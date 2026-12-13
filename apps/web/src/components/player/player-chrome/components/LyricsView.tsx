/* eslint-disable */
// @ts-nocheck
function LyricsView() {
  const player = usePlayer();
  const activeLineRef = useRef<HTMLButtonElement>(null);
  const manualUntil = useRef(0);
  const activeLine =
    player.lyrics?.synced?.reduce(
      (active, item, index) => (item.t_ms <= player.currentTime * 1000 ? index : active),
      -1,
    ) ?? -1;
  const track = player.track;
  const seekMax = player.isPreview ? 40 : player.duration || (track?.durationMs ?? 0) / 1000;

  useEffect(() => {
    if (Date.now() < manualUntil.current) return;
    activeLineRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
  }, [activeLine]);

  return (
    <div className="lyrics-view">
      <header className="lyrics-topbar">
        <button
          className="btn-icon lyrics-back"
          aria-label="Back to player"
          onClick={player.hideLyrics}
        >
          <CaretDown size={24} />
        </button>
        {track ? (
          <>
            <Cover track={track} size={40} />
            <span className="lyrics-track-meta">
              <strong>{track.title}</strong>
              <small>{track.artist}</small>
            </span>
          </>
        ) : null}
      </header>
      <div
        className="lyrics-scroll"
        onWheel={() => {
          manualUntil.current = Date.now() + 3500;
        }}
        onTouchMove={() => {
          manualUntil.current = Date.now() + 3500;
        }}
      >
        {player.lyricsLoading ? (
          <p className="lyrics-message lyrics-loading" role="status" aria-busy="true">
            <LoadingSpinner />
            Loading lyrics…
          </p>
        ) : !player.lyrics?.synced?.length && !player.lyrics?.plain ? (
          <p className="lyrics-message">Lyrics aren’t available for this song yet.</p>
        ) : player.lyrics?.synced?.length ? (
          player.lyrics.synced.map((line, index) => (
            <button
              ref={index === activeLine ? activeLineRef : null}
              className={`lyric-line ${index === activeLine ? 'lyric-active' : ''}`}
              aria-current={index === activeLine ? 'true' : undefined}
              key={`${line.t_ms}-${index}`}
              onClick={() => player.seek(line.t_ms / 1000)}
            >
              {line.line}
            </button>
          ))
        ) : (
          <>
            {!player.lyrics?.synced?.length && (
              <p className="lyrics-message">These lyrics aren’t time-synced for this song.</p>
            )}
            <p className="plain-lyrics">{player.lyrics?.plain}</p>
          </>
        )}
      </div>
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
    </div>
  );
}
