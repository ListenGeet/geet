/* eslint-disable */
// @ts-nocheck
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
