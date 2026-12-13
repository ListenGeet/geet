/* eslint-disable */
// @ts-nocheck
        <section className="library-playlists">
          <div className="library-collections" aria-label="Pinned collections">
            <button
              className="library-collection library-collection-favorites"
              onClick={() => setTab('Favourites')}
            >
              <span className="library-collection-icon">
                <Icon icon={Heart} size={22} on />
              </span>
              <span className="library-collection-copy">
                <strong>Liked songs</strong>
                <small>{favourites.length} saved tracks</small>
              </span>
              {favoriteTracks[0] ? (
                <Image
                  src={cdnAsset(favoriteTracks[0].coverUrl ?? '/illustrations/cover-fallback.svg')}
                  alt=""
                  width={58}
                  height={58}
                  unoptimized
                />
              ) : (
                <span className="library-collection-art library-art-heart">
                  <Icon icon={Heart} size={25} on />
                </span>
              )}
            </button>
            <button
              className="library-collection library-collection-downloads"
              onClick={() => setTab('Downloads')}
            >
              <span className="library-collection-icon">
                <Icon icon={DownloadSimple} size={22} />
              </span>
              <span className="library-collection-copy">
                <strong>Downloads</strong>
                <small>{downloads.length} on this device</small>
              </span>
              {downloads[0] ? (
                <Image
                  src={cdnAsset(downloads[0].coverUrl ?? '/illustrations/cover-fallback.svg')}
                  alt=""
                  width={58}
                  height={58}
                  unoptimized
                />
              ) : (
                <span className="library-collection-art library-art-download">
                  <Icon icon={DownloadSimple} size={25} />
                </span>
              )}
            </button>
          </div>
          <div className="library-section-heading">
            <div>
              <span className="library-eyebrow">MADE BY YOU</span>
              <h2>Your playlists</h2>
            </div>
            <span className="library-section-count">{playlists.length}</span>
          </div>
          {visiblePlaylists.length ? (
            <div className={`track-list ${view === 'grid' ? 'library-grid' : ''}`}>
              {visiblePlaylists.map((list) => (
                <Link className="track-row" href={`/playlist/${list.id}`} key={list.id}>
                  <span className="track-row-main">
                    <strong>{list.name}</strong>
                    <small>{list.playlist_tracks?.length ?? 0} songs</small>
                  </span>
                  <span aria-hidden="true">›</span>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Make it yours"
              sentence="Create a playlist for the songs you want to hear together."
              action={
                <button className="btn btn-primary" onClick={() => void createPlaylist()}>
                  Create playlist
                </button>
              }
            />
          )}
        </section>
