/* eslint-disable */
// @ts-nocheck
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
