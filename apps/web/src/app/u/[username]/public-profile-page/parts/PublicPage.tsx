/* eslint-disable */
// @ts-nocheck
    <main className="public-page public-profile-page">
      <div className="public-profile-head">
        <div className="artist-avatar">
          {profile.avatarUrl ? (
            <img src={profile.avatarUrl} alt="" />
          ) : (
            name.charAt(0).toUpperCase()
          )}
        </div>
        <h1>{name}</h1>
        <p>@{profile.username}</p>

        {status === 'guest' ? (
          <>
            <p>Sign in to add friends.</p>
            <Link className="btn btn-primary" href={`/sign-in?redirect_url=/u/${profile.username}`}>
              Sign in
            </Link>
          </>
        ) : isMe ? (
          <p className="hint-text">This is your public profile.</p>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            disabled={requestSent || sending}
            onClick={handleAddFriend}
          >
            {requestSent ? 'Request sent' : sending ? 'Sending…' : 'Add friend'}
          </button>
        )}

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

        {qrOpen && shareUrl && (
          <div className="qr-container" style={{ marginTop: 20 }}>
            <QRCode text={shareUrl} size={160} />
            <p className="qr-caption">Scan to add on Geet</p>
          </div>
        )}
      </div>
    </main>
