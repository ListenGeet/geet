/* eslint-disable */
// @ts-nocheck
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
