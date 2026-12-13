/* eslint-disable */
// @ts-nocheck
        <section className="admin-workspace">
          <div>
            <h1>Reports</h1>
            <div className="admin-filters">
              <select
                aria-label="Filter reports by status"
                onChange={(event) => {
                  void api<{ items: Report[] }>(`/api/admin/reports?status=${event.target.value}`)
                    .then(setData)
                    .catch((cause) => setError(String(cause)));
                }}
              >
                <option value="open">Open</option>
                <option value="dismissed">Dismissed</option>
                <option value="removed">Removed</option>
              </select>
              <select
                aria-label="Filter reports by kind"
                onChange={(event) => {
                  void api<{ items: Report[] }>(`/api/admin/reports?kind=${event.target.value}`)
                    .then(setData)
                    .catch((cause) => setError(String(cause)));
                }}
              >
                <option value="">All kinds</option>
                <option value="song">Song report</option>
                <option value="copyright">Copyright</option>
              </select>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Song</th>
                    <th>Reason</th>
                    <th>Kind</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.map((report) => (
                    <tr key={report.id}>
                      <td>
                        <button
                          type="button"
                          className="admin-row-button"
                          onClick={() => setSelectedReport(report)}
                        >
                          {report.tracks?.title ?? 'Song unavailable'}
                          <small>{report.tracks?.artist ?? ''}</small>
                        </button>
                      </td>
                      <td>{report.reason}</td>
                      <td>{report.kind === 'copyright' ? 'Copyright' : 'Song'}</td>
                      <td>{new Date(report.created_at).toLocaleDateString()}</td>
                      <td>{report.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {selectedReport ? (
            <aside className="admin-review" aria-label="Report review">
              <button className="admin-close" type="button" onClick={() => setSelectedReport(null)}>
                Close
              </button>
              <h2>{selectedReport.tracks?.title ?? 'Song unavailable'}</h2>
              <p>{selectedReport.tracks?.artist}</p>
              <dl>
                <dt>Reason</dt>
                <dd>{selectedReport.reason}</dd>
                <dt>Details</dt>
                <dd>{selectedReport.note || 'No additional note.'}</dd>
                <dt>Reported</dt>
                <dd>{new Date(selectedReport.created_at).toLocaleString()}</dd>
                {selectedReport.kind === 'copyright' ? (
                  <>
                    <dt>Claimant</dt>
                    <dd>{String(selectedReport.claimant?.name ?? 'Copyright claimant')}</dd>
                    <dt>Contact</dt>
                    <dd>{String(selectedReport.claimant?.email ?? '')}</dd>
                    <dt>Work</dt>
                    <dd>{String(selectedReport.claimant?.work ?? '')}</dd>
                    <dt>Location</dt>
                    <dd>{String(selectedReport.claimant?.location ?? '')}</dd>
                  </>
                ) : null}
              </dl>
              {selectedReport.track_id ? (
                <Link href={`/t/${selectedReport.track_id}`} target="_blank">
                  Open song page
                </Link>
              ) : null}
              <div className="admin-actions">
                <button
                  className="btn btn-secondary"
                  type="button"
                  onClick={() => void actOnReport('dismiss')}
                >
                  Dismiss report
                </button>
                <button
                  className="btn btn-secondary"
                  type="button"
                  onClick={() => void actOnReport('hide')}
                >
                  Hide track
                </button>
                <button
                  className="btn btn-danger"
                  type="button"
                  onClick={() => void actOnReport('remove')}
                >
                  Remove track
                </button>
              </div>
            </aside>
          ) : null}
        </section>
