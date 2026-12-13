/* eslint-disable */
// @ts-nocheck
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
