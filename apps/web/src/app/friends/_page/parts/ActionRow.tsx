/* eslint-disable */
// @ts-nocheck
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
