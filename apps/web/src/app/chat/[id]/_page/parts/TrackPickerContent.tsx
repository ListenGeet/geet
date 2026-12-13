/* eslint-disable */
// @ts-nocheck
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
