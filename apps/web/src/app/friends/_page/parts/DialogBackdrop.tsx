/* eslint-disable */
// @ts-nocheck
        <div className="dialog-backdrop" onClick={() => setAddFriendOpen(false)}>
          <aside
            className="add-friend-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Add friend"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="add-friend-header">
              <div>
                <span className="friends-eyebrow">GROW YOUR CIRCLE</span>
                <h2>Add a friend</h2>
                <p>Find people by username or share your profile link.</p>
              </div>
              <button
                type="button"
                className="btn-icon"
                aria-label="Close"
                onClick={() => setAddFriendOpen(false)}
              >
                ×
              </button>
            </div>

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

            <div className="add-friend-divider">
              <span>OR SHARE YOUR PROFILE</span>
            </div>

            <div className="add-friend-share">
              <div className="add-friend-share-copy">
                <div className="add-friend-section-label">
                  <span className="add-friend-step">02</span>
                  <div>
                    <strong>Share your profile</strong>
                    <span>Anyone with your link can find you on Geet.</span>
                  </div>
                </div>
                <div className="add-friend-link-box">
                  <span>{shareUrl || 'Your profile link is not available yet.'}</span>
                  <button
                    type="button"
                    className="btn-icon"
                    aria-label="Copy profile link"
                    disabled={!shareUrl}
                    onClick={() => {
                      void navigator.clipboard.writeText(shareUrl);
                      window.dispatchEvent(
                        new CustomEvent('geet:toast', { detail: 'Link copied.' }),
                      );
                    }}
                  >
                    <Icon icon={Copy} size={18} />
                  </button>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary add-friend-share-button"
                  disabled={!shareUrl}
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
                  Share profile link
                </button>
              </div>
              {shareUrl && (
                <div className="add-friend-qr">
                  <div className="add-friend-qr-paper">
                    <QRCode text={shareUrl} size={132} />
                  </div>
                  <span>Scan to find me</span>
                </div>
              )}
            </div>
          </aside>
        </div>
