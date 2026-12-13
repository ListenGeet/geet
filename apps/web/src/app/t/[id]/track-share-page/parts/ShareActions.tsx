/* eslint-disable */
// @ts-nocheck
      <div className="share-actions">
        <button
          className="btn btn-primary"
          onClick={() => void player.playTrack(track, [track], 'Track share page')}
        >
          <Icon icon={Play} size={18} />
          {status === 'guest' ? 'Play 40-second preview' : 'Play'}
        </button>
        {status === 'guest' ? (
          <>
            <p>Sign in to hear the full song</p>
            <Link className="btn btn-secondary" href="/sign-in">
              Sign in
            </Link>
          </>
        ) : (
          <>
            <button className="btn btn-secondary" disabled title="Playlists arrive in Phase 4.">
              Add to playlist
            </button>
            <Link className="btn btn-secondary" href="/">
              Open in Geet
            </Link>
          </>
        )}
      </div>
