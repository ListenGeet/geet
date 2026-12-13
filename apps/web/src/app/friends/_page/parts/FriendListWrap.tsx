/* eslint-disable */
// @ts-nocheck
            <div className="friend-list-wrap">
              <div className="friends-list-heading">
                <div>
                  <span className="friends-eyebrow">YOUR CIRCLE</span>
                  <h2>Friends</h2>
                </div>
                <label className="friend-search">
                  <span className="sr-only">Search friends</span>
                  <input
                    value={friendQuery}
                    onChange={(event) => setFriendQuery(event.target.value)}
                    placeholder="Find a friend"
                  />
                </label>
              </div>
              <div className="friend-list">
                {filteredFriends.length === 0 ? (
                  <p className="friend-search-empty">No friends match “{friendQuery}”.</p>
                ) : (
                  filteredFriends.map((f) => {
                    const name = f.displayName ?? f.username ?? 'Friend';
                    return (
                      <div key={f.id} className="friend-row">
                        <button
                          type="button"
                          className="friend-row-main"
                          onClick={() => void openChatWithFriend(f.id)}
                        >
                          {f.avatarUrl ? (
                            <img
                              src={f.avatarUrl}
                              alt=""
                              className="avatar-40"
                              width={40}
                              height={40}
                            />
                          ) : (
                            <div className="avatar-fallback-40">{name[0]?.toUpperCase()}</div>
                          )}
                          <div className="friend-row-info">
                            <strong>{name}</strong>
                            {f.listening ? (
                              <span className="friend-status active">
                                <Equalizer />
                                Listening to {f.listening.trackTitle}
                              </span>
                            ) : f.username ? (
                              <span className="friend-username">@{f.username}</span>
                            ) : null}
                          </div>
                        </button>

                        <div className="friend-row-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-xs friend-message-button"
                            aria-label={`Message ${name}`}
                            onClick={() => openChatWithFriend(f.id)}
                          >
                            <Icon icon={ChatCircleText} size={20} />
                            <span>Message</span>
                          </button>
                          <details className="friend-options">
                            <summary className="btn-icon" aria-label={`More options for ${name}`}>
                              <Icon icon={DotsThree} size={20} />
                            </summary>
                            <div className="friend-options-menu" role="menu">
                              <button
                                type="button"
                                role="menuitem"
                                onClick={(event) => {
                                  event.currentTarget.closest('details')?.removeAttribute('open');
                                  void handleRemoveFriend(f.id, name);
                                }}
                              >
                                Remove friend
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={(event) => {
                                  event.currentTarget.closest('details')?.removeAttribute('open');
                                  void handleBlockUser(f.id, name);
                                }}
                              >
                                Block
                              </button>
                            </div>
                          </details>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
