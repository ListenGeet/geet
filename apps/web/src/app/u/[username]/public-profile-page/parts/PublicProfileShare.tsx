/* eslint-disable */
// @ts-nocheck
        <div className="public-profile-share" style={{ marginTop: 24 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              if (navigator.share && shareUrl) {
                void navigator.share({ title: name, text: `Add ${name} on Geet`, url: shareUrl });
              } else if (shareUrl) {
                void navigator.clipboard.writeText(shareUrl);
                window.dispatchEvent(new CustomEvent('geet:toast', { detail: 'Link copied.' }));
              }
            }}
          >
            Share link
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setQrOpen(!qrOpen)}
          >
            {qrOpen ? 'Hide QR' : 'Show QR'}
          </button>
        </div>
