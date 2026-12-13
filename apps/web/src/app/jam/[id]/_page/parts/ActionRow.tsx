/* eslint-disable */
// @ts-nocheck
            <div className="action-row" style={{ marginBottom: 16 }}>
              <button
                type="button"
                className="btn btn-secondary btn-block"
                onClick={() => {
                  const shareUrl = `${window.location.origin}/j/${jam.code}`;
                  if (navigator.share) {
                    void navigator.share({
                      title: 'Geet Jam',
                      text: `Listen with me on Geet: code ${jam.code}`,
                      url: shareUrl,
                    });
                  } else {
                    void navigator.clipboard.writeText(shareUrl);
                    window.dispatchEvent(new CustomEvent('geet:toast', { detail: 'Link copied.' }));
                  }
                }}
              >
                Copy link / Share
              </button>
            </div>
