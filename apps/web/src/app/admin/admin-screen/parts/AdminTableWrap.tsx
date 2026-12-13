/* eslint-disable */
// @ts-nocheck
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
