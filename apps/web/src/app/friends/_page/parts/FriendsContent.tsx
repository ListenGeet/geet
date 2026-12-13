/* eslint-disable */
// @ts-nocheck
        <section className="friends-content">
          {dataError && friends.length > 0 ? (
            <SocialLoadError message="Couldn't refresh your circle." onRetry={retryLoadData} />
          ) : null}
          {/* Listening now horizontal row */}
          {listeningFriends.length > 0 && (
            <div className="listening-now-section">
              <div className="friends-section-title">
                <div>
                  <span className="friends-eyebrow">RIGHT NOW</span>
                  <h2>On repeat</h2>
                </div>
                <span className="friends-live-count">{listeningFriends.length} listening</span>
              </div>
              <div className="listening-now-scroll">
                {listeningFriends.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className="listening-avatar-card"
                    onClick={() => void openChatWithFriend(f.id)}
                  >
                    <div className="avatar-ring-yellow">
                      {f.avatarUrl ? (
                        <img
                          src={f.avatarUrl}
                          alt=""
                          width={56}
                          height={56}
                          className="avatar-56"
                        />
                      ) : (
                        <div className="avatar-fallback-56">
                          {(f.displayName ?? f.username ?? 'F')[0]?.toUpperCase()}
                        </div>
                      )}
                    </div>
                    <span className="listening-name">
                      {f.displayName?.split(' ')[0] ?? f.username}
                    </span>
                    <span className="listening-song-title truncate">
                      {f.listening?.trackTitle} · {f.listening?.artist}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Friend list */}
          {dataLoading ? (
            <SocialRowsSkeleton label="Loading your circle" />
          ) : dataError && friends.length === 0 ? (
            <SocialLoadError message="Couldn't load your circle." onRetry={retryLoadData} />
          ) : friends.length === 0 ? (
            <div className="friends-empty">
              <Equalizer paused />
              <h2>No friends yet</h2>
              <p>Add someone by their username, or share your link.</p>
              <div className="action-row">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setAddFriendOpen(true)}
                >
                  Add friend
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    if (navigator.share && shareUrl) {
                      void navigator.share({
                        title: 'Geet',
                        text: 'Add me on Geet',
                        url: shareUrl,
                      });
                    } else if (shareUrl) {
                      void navigator.clipboard.writeText(shareUrl);
                      window.dispatchEvent(
                        new CustomEvent('geet:toast', { detail: 'Link copied.' }),
                      );
                    }
                  }}
                >
                  Share my link
                </button>
              </div>
            </div>
          ) : (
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
          )}
        </section>
