/* eslint-disable */
// @ts-nocheck
            <div className="requests-group">
              <div className="friends-section-title">
                <div>
                  <span className="friends-eyebrow">WAITING ON</span>
                  <h2>Sent</h2>
                </div>
                <span className="friends-live-count">{outgoingRequests.length} pending</span>
              </div>
              {outgoingRequests.map((r) => {
                const name = r.user.displayName ?? r.user.username ?? 'User';
                return (
                  <div key={r.id} className="request-row">
                    {r.user.avatarUrl ? (
                      <img
                        src={r.user.avatarUrl}
                        alt=""
                        className="avatar-40"
                        width={40}
                        height={40}
                      />
                    ) : (
                      <div className="avatar-fallback-40">{name[0]?.toUpperCase()}</div>
                    )}
                    <div className="request-info">
                      <strong>{name}</strong>
                      <span className="status-sub">Pending</span>
                    </div>
                    <button
                      type="button"
                      className="btn-text btn-xs"
                      onClick={() => handleRespond(r.id, 'cancel')}
                    >
                      Cancel
                    </button>
                  </div>
                );
              })}
            </div>
