/* eslint-disable */
// @ts-nocheck
    <main className="share-page public-page">
      <Image
        className="share-cover"
        src={cdnAsset(track.coverUrl ?? '/illustrations/cover-fallback.svg')}
        alt={`${track.album || track.title} cover`}
        width={320}
        height={320}
        unoptimized
        onError={(event) => {
          event.currentTarget.src = cdnAsset('/illustrations/cover-fallback.svg');
        }}
      />
      <h1>{track.title}</h1>
      <Link className="share-artist" href={`/artist/${encodeURIComponent(track.artist)}`}>
        {track.artist}
      </Link>
      <div className="track-meta-chips">
        {track.language ? <span>{track.language}</span> : null}
        {track.genre ? <span>{track.genre}</span> : null}
      </div>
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
      <Link className="report-link" href={`/copyright?track=${encodeURIComponent(track.id)}`}>
        Report this song
      </Link>
    </main>
