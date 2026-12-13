/* eslint-disable */
// @ts-nocheck
            <div className="track-picker-content">
              <p className="jam-suggestions-label">
                {searchSongQuery.trim() ? 'Search results' : 'Popular songs to add'}
              </p>
              {searchSongResults.map((t) => (
                <div
                  key={t.id}
                  className="picker-track-row"
                  onClick={() => handleAddSongToQueue(t)}
                >
                  <img src={t.coverUrl ?? `/api/cover/${t.id}`} alt="" width={44} height={44} />
                  <div>
                    <strong>{t.title}</strong>
                    <p>{t.artist}</p>
                  </div>
                </div>
              ))}
              {searchSongResults.length === 0 ? (
                <p className="empty-sub">
                  {searchSongQuery.trim()
                    ? 'No songs found. Try another search.'
                    : 'No suggestions yet. Search for a song to add.'}
                </p>
              ) : null}
            </div>
