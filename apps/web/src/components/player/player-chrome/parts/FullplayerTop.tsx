/* eslint-disable */
// @ts-nocheck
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
