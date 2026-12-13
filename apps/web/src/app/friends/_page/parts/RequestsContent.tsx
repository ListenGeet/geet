/* eslint-disable */
// @ts-nocheck
        <section className="requests-content">
          {dataError && (incomingRequests.length > 0 || outgoingRequests.length > 0) ? (
            <SocialLoadError message="Couldn't refresh friend requests." onRetry={retryLoadData} />
          ) : null}
          <div className="requests-group">
            <div className="friends-section-title">
              <div>
                <span className="friends-eyebrow">YOUR INBOX</span>
                <h2>Incoming</h2>
              </div>
              <span className="friends-live-count">{incomingRequests.length} pending</span>
            </div>
            {dataLoading ? (
              <SocialRowsSkeleton label="Loading friend requests" />
            ) : dataError && incomingRequests.length === 0 && outgoingRequests.length === 0 ? (
              <SocialLoadError message="Couldn't load friend requests." onRetry={retryLoadData} />
            ) : incomingRequests.length === 0 ? (
              <p className="empty-sub">No requests right now.</p>
            ) : (
              incomingRequests.map((r) => {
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
                      {r.user.username && <span>@{r.user.username}</span>}
                    </div>
                    <div className="request-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-xs"
                        onClick={() => handleRespond(r.id, 'accept')}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        className="btn-text btn-xs"
                        onClick={() => handleRespond(r.id, 'decline')}
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {outgoingRequests.length > 0 && (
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
          )}
        </section>
