/* eslint-disable */
// @ts-nocheck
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
