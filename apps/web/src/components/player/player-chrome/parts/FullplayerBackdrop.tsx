/* eslint-disable */
// @ts-nocheck
        <div
          className="fullplayer-backdrop"
          role="presentation"
          onClick={() => player.showFull(false)}
        >
          <section
            className="fullplayer"
            role="dialog"
            aria-modal="true"
            aria-label={`Now playing ${track.title}`}
            onClick={(event) => event.stopPropagation()}
          >
            <header className="fullplayer-top">
              <button
                className="btn-icon"
                aria-label="Close player"
                onClick={() => player.showFull(false)}
              >
                <Icon icon={CaretDown} />
              </button>
              <div>
                <small>Now playing</small>
              </div>
              <div className="fullplayer-top-actions">
                <SleepTimerButton sleepMinutes={sleepMinutes} setSleepMinutes={setSleepMinutes} />
                <div className="player-menu-wrap">
                  <button
                    className="btn-icon"
                    aria-label="Player menu"
                    aria-expanded={menuOpen}
                    onClick={() => setMenuOpen((value) => !value)}
                  >
                    <Icon icon={DotsThree} />
                  </button>
                  {menuOpen && (
                    <div className="menu player-menu">
                      <button
                        className="menu-item"
                        onClick={() => {
                          player.showQueue(true);
                          setMenuOpen(false);
                        }}
                      >
                        Queue
                      </button>
                      {me?.showLyrics !== false ? (
                        <button
                          className="menu-item"
                          onClick={() => {
                            void player.showLyrics();
                            setMenuOpen(false);
                          }}
                        >
                          Lyrics
                        </button>
                      ) : null}
                      <button
                        className="menu-item"
                        onClick={() => {
                          void openPlaylists();
                          setMenuOpen(false);
                        }}
                      >
                        Add to playlist
                      </button>
                      <button
                        className="menu-item"
                        onClick={() => {
                          void downloadTrack();
                          setMenuOpen(false);
                        }}
                      >
                        Download
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </header>
            {player.lyricsOpen && player.lyrics ? (
              <LyricsView />
            ) : (
              <div className="fullplayer-body">
                <div className="fullplayer-art">
                  <Cover track={track} size={420} />
                </div>
                <div className="fullplayer-info">
                  <div className="fullplayer-title">
                    <div>
                      <h2>{track.title}</h2>
                      <Link href={`/artist/${encodeURIComponent(track.artist)}`}>
                        {track.artist}
                      </Link>
                    </div>
                    <FavoriteButton
                      track={track}
                      onGuestClick={() => player.openGate('favourite')}
                    />
                  </div>
                  <ProgressBar
                    currentTime={player.currentTime}
                    duration={max}
                    isPreview={player.isPreview}
                    seek={player.seek}
                  />
                  <Transport size="large" />
                  <div className="fullplayer-volume">
                    <button
                      className="btn-icon"
                      aria-label={player.muted ? 'Unmute' : 'Mute'}
                      onClick={() => player.setVolume(player.muted ? 1 : 0)}
                    >
                      <Icon icon={player.muted ? SpeakerX : SpeakerHigh} />
                    </button>
                    <input
                      aria-label="Volume"
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={player.volume}
                      onChange={(event) => player.setVolume(Number(event.target.value))}
                    />
                    <span>{Math.round(player.volume * 100)}%</span>
                    {me?.showLyrics !== false ? (
                      <button
                        className="btn-icon"
                        aria-label="Lyrics"
                        onClick={() => void player.showLyrics()}
                      >
                        <Icon icon={MicrophoneStage} />
                      </button>
                    ) : null}
                  </div>
                  <div className="fullplayer-discovery">
                    {me?.showLyrics !== false ? <LyricsPreview /> : null}
                    <UpNext />
                  </div>
                  {sleepMinutes !== null && sleepMinutes >= 0 && (
                    <p className="sleep-note">Sleep timer · {sleepMinutes} min</p>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
