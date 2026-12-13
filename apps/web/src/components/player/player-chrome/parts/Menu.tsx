/* eslint-disable */
// @ts-nocheck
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
