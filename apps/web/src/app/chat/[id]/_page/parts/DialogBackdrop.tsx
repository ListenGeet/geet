/* eslint-disable */
// @ts-nocheck
        <div className="dialog-backdrop" onClick={() => setTrackPickerOpen(false)}>
          <aside
            className="suggest-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Share a song"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sheet-header">
              <h2>Share a song</h2>
              <button
                type="button"
                className="btn-icon"
                aria-label="Close"
                onClick={() => setTrackPickerOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="tab-strip">
              <button
                type="button"
                className={`tab-btn ${pickerTab === 'now' ? 'tab-btn-active' : ''}`}
                onClick={() => setPickerTab('now')}
              >
                Now playing
              </button>
              <button
                type="button"
                className={`tab-btn ${pickerTab === 'favorites' ? 'tab-btn-active' : ''}`}
                onClick={() => setPickerTab('favorites')}
              >
                Favourites
              </button>
              <button
                type="button"
                className={`tab-btn ${pickerTab === 'search' ? 'tab-btn-active' : ''}`}
                onClick={() => setPickerTab('search')}
              >
                Search
              </button>
            </div>

            <div className="track-picker-content">
              {pickerTab === 'now' &&
                (player.track ? (
                  <div
                    className="picker-track-row"
                    onClick={() => void handleSendTrack(player.track!)}
                  >
                    <img
                      src={player.track.coverUrl ?? `/api/cover/${player.track.id}`}
                      alt=""
                      width={44}
                      height={44}
                    />
                    <div>
                      <strong>{player.track.title}</strong>
                      <p>{player.track.artist}</p>
                    </div>
                  </div>
                ) : (
                  <p className="empty-sub">Nothing is playing right now.</p>
                ))}

              {pickerTab === 'favorites' &&
                (favorites.length === 0 ? (
                  <p className="empty-sub">No favourite songs yet.</p>
                ) : (
                  favorites.map((t) => (
                    <div
                      key={t.id}
                      className="picker-track-row"
                      onClick={() => void handleSendTrack(t)}
                    >
                      <img src={t.coverUrl ?? `/api/cover/${t.id}`} alt="" width={44} height={44} />
                      <div>
                        <strong>{t.title}</strong>
                        <p>{t.artist}</p>
                      </div>
                    </div>
                  ))
                ))}

              {pickerTab === 'search' && (
                <>
                  <input
                    type="text"
                    className="field-input"
                    placeholder="Search songs"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchResults.map((t) => (
                    <div
                      key={t.id}
                      className="picker-track-row"
                      onClick={() => void handleSendTrack(t)}
                    >
                      <img src={t.coverUrl ?? `/api/cover/${t.id}`} alt="" width={44} height={44} />
                      <div>
                        <strong>{t.title}</strong>
                        <p>{t.artist}</p>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          </aside>
        </div>
