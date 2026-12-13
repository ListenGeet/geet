/* eslint-disable */
// @ts-nocheck
        <section className="admin-workspace">
          <div>
            <h1>Tracks</h1>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Song</th>
                    <th>Language</th>
                    <th>Status</th>
                    <th>Plays</th>
                    <th>File size</th>
                  </tr>
                </thead>
                <tbody>
                  {tracks.map((track) => (
                    <tr key={track.id}>
                      <td>
                        <button
                          type="button"
                          className="admin-row-button"
                          onClick={() => setSelectedTrack(track)}
                        >
                          {track.title}
                          <small>{track.artist}</small>
                        </button>
                      </td>
                      <td>{track.language ?? 'â€”'}</td>
                      <td>{track.status}</td>
                      <td>{fmt(track.plays)}</td>
                      <td>
                        {track.track_files?.reduce((n, item) => n + Number(item.size_bytes ?? 0), 0)
                          ? size(
                              track.track_files.reduce(
                                (n, item) => n + Number(item.size_bytes ?? 0),
                                0,
                              ),
                            )
                          : 'â€”'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {selectedTrack ? (
            <aside className="admin-review" aria-label="Track details">
              <button className="admin-close" type="button" onClick={() => setSelectedTrack(null)}>
                Close
              </button>
              <h2>{selectedTrack.title}</h2>
              <p>
                {selectedTrack.artist} Â· {selectedTrack.status} Â· {fmt(selectedTrack.plays)} plays
              </p>
              <button
                className="btn btn-secondary"
                type="button"
                onClick={() =>
                  void player.playTrack(
                    {
                      id: selectedTrack.id,
                      title: selectedTrack.title,
                      artist: selectedTrack.artist,
                      durationMs: selectedTrack.duration_ms,
                    },
                    [],
                    'Admin',
                  )
                }
              >
                Play full song
              </button>
              <div className="admin-edit-fields">
                <label>
                  Title
                  <input id="edit-title" defaultValue={selectedTrack.title} />
                </label>
                <label>
                  Artist
                  <input id="edit-artist" defaultValue={selectedTrack.artist} />
                </label>
                <label>
                  Album
                  <input id="edit-album" defaultValue={selectedTrack.album ?? ''} />
                </label>
                <label>
                  Language
                  <input id="edit-language" defaultValue={selectedTrack.language ?? ''} />
                </label>
                <label>
                  Genre
                  <input id="edit-genre" defaultValue={selectedTrack.genre ?? ''} />
                </label>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    const value = (id: string) =>
                      (document.getElementById(id) as HTMLInputElement).value;
                    void post('/api/admin/tracks', 'PATCH', {
                      trackId: selectedTrack.id,
                      title: value('edit-title'),
                      artist: value('edit-artist'),
                      album: value('edit-album') || null,
                      language: value('edit-language') || null,
                      genre: value('edit-genre') || null,
                    });
                  }}
                >
                  Save changes
                </button>
              </div>
              <div className="admin-actions">
                <button
                  className="btn btn-secondary"
                  type="button"
                  onClick={() =>
                    void actOnTrack(selectedTrack.status === 'hidden' ? 'unhide' : 'hide')
                  }
                >
                  {selectedTrack.status === 'hidden' ? 'Unhide' : 'Hide'}
                </button>
                {selectedTrack.status === 'failed' ? (
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() => void actOnTrack('retry')}
                  >
                    Retry processing
                  </button>
                ) : null}
                <button
                  className="btn btn-danger"
                  type="button"
                  onClick={() => void actOnTrack('remove')}
                >
                  Remove
                </button>
              </div>
              {selectedTrack.error ? <p className="admin-alert">{selectedTrack.error}</p> : null}
            </aside>
          ) : null}
        </section>
