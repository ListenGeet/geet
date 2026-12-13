/* eslint-disable */
// @ts-nocheck
            <div className="add-friend-field-wrap">
              <div className="add-friend-section-label">
                <span className="add-friend-step">01</span>
                <div>
                  <strong>Search by username</strong>
                  <span>Enter their Geet handle to find their profile.</span>
                </div>
              </div>
              <label htmlFor="friend-username" className="add-friend-username-label">
                <span aria-hidden="true" className="add-friend-at">
                  @
                </span>
                <input
                  id="friend-username"
                  type="text"
                  className="field-input"
                  placeholder="Search a username"
                  value={searchUsername}
                  onChange={(e) => setSearchUsername(e.target.value)}
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={20}
                />
                <Icon icon={MagnifyingGlass} size={19} />
              </label>

              <div className="add-friend-search-status" role="status" aria-live="polite">
                {searchingUser && (
                  <span className="add-friend-loading">
                    <LoadingSpinner />
                    Looking for that profile…
                  </span>
                )}
                {!searchingUser && searchStatus && (
                  <span className="text-danger">{searchStatus}</span>
                )}
              </div>

              {userPreview && (
                <div className="user-preview-card add-friend-preview">
                  {userPreview.avatarUrl ? (
                    <img
                      src={userPreview.avatarUrl}
                      alt=""
                      className="avatar-48"
                      width={48}
                      height={48}
                    />
                  ) : (
                    <div className="avatar-fallback-48">
                      {(userPreview.displayName ?? userPreview.username)[0]?.toUpperCase()}
                    </div>
                  )}
                  <div>
                    <strong>{userPreview.displayName ?? userPreview.username}</strong>
                    <p>@{userPreview.username}</p>
                  </div>
                  <span className="add-friend-preview-ready">Profile found</span>
                </div>
              )}

              <button
                type="button"
                className="btn btn-primary btn-block"
                disabled={!userPreview || sendingRequest}
                onClick={handleSendRequest}
              >
                <Icon icon={UserPlus} size={18} />
                {sendingRequest ? 'Sending…' : 'Send request'}
              </button>
            </div>
