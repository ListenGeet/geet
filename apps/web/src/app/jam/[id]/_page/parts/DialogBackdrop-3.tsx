/* eslint-disable */
// @ts-nocheck
        <div className="dialog-backdrop" onClick={() => setAddSongSheetOpen(false)}>
          <aside
            className="suggest-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Add songs to jam"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sheet-header">
              <h2>Add songs</h2>
              <button
                type="button"
                className="btn-icon"
                aria-label="Close"
                onClick={() => setAddSongSheetOpen(false)}
              >
                ×
              </button>
            </div>

            <input
              type="text"
              className="field-input"
              placeholder="Search or pick a popular song"
              value={searchSongQuery}
              onChange={(e) => setSearchSongQuery(e.target.value)}
            />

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
          </aside>
        </div>
