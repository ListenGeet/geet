/* eslint-disable */
// @ts-nocheck
      <header className="library-intro">
        <div className="library-intro-copy">
          <span className="library-eyebrow">YOUR MUSIC, YOUR WAY</span>
          <h1>Your Library</h1>
          <p>Everything you save, ready when you are.</p>
        </div>
        <div className="library-intro-actions">
          <Link className="btn btn-secondary" href="/jam">
            <Icon icon={UsersThree} size={18} />
            <span>Start a jam</span>
          </Link>
          {tab === 'Playlists' ? (
            <button
              className="btn btn-primary library-create-button"
              disabled={busy}
              onClick={() => void createPlaylist()}
            >
              <Icon icon={Plus} size={18} />
              <span>Create playlist</span>
            </button>
          ) : null}
        </div>
      </header>
