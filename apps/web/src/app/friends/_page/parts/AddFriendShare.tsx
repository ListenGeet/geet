/* eslint-disable */
// @ts-nocheck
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
