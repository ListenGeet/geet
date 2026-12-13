/* eslint-disable */
// @ts-nocheck
        <div className="jam-cover-container">
          <div className="jam-artwork-wrap">
            <img
              src={cdnAsset(currentSong?.coverUrl ?? '/illustrations/cover-fallback.svg')}
              alt=""
              className="jam-cover-320"
              width={320}
              height={320}
            />
            {jam.isPlaying && currentSong && (
              <span className="jam-cover-playing-label">
                <span aria-hidden="true" />
                PLAYING TOGETHER
              </span>
            )}
          </div>
          <div className="jam-track-meta">
            <span className="jam-now-playing-label">NOW PLAYING</span>
            <h2>{currentSong?.title ?? 'Choose a song for the room'}</h2>
            <p>{currentSong?.artist ?? 'Add a song to the queue to get started.'}</p>
          </div>
        </div>
