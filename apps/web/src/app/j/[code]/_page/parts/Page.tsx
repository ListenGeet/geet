/* eslint-disable */
// @ts-nocheck
    <main className="page phase5-join-page">
      {error ? (
        <div className="phase5-join-state phase5-join-error">
          <span className="social-page-eyebrow">JAM INVITE</span>
          <h1>That jam is unavailable</h1>
          <p className="hint-text">{error}</p>
          <div className="action-row">
            <Link href="/jam" className="btn btn-primary">
              Start your own
            </Link>
            <Link href="/" className="btn btn-secondary">
              Back
            </Link>
          </div>
        </div>
      ) : (
        <div className="phase5-join-state">
          <span className="social-page-eyebrow">YOU’RE INVITED</span>
          <h1>Joining the jam</h1>
          <p>
            Room code <strong>{code.toUpperCase()}</strong>
          </p>
          <p className="hint-text">Getting the music ready…</p>
        </div>
      )}
    </main>
