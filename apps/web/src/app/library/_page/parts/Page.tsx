/* eslint-disable */
// @ts-nocheck
    <main className="page library-page">
      {!online ? (
        <div className="guest-strip" role="status">
          You’re offline. Saved songs are ready in Downloads.
        </div>
      ) : null}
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
      <nav className="library-tabs" aria-label="Library sections">
        {TABS.map((item) => (
          <button
            key={item}
            className={`chip ${tab === item ? 'chip-selected' : ''}`}
            aria-pressed={tab === item}
            onClick={() => setTab(item)}
          >
            {item}
            <span className="library-tab-count">
              {item === 'Playlists'
                ? playlists.length
                : item === 'Favourites'
                  ? favourites.length
                  : item === 'Downloads'
                    ? downloads.length
                    : history.length}
            </span>
          </button>
        ))}
      </nav>
      {tab === 'Playlists' || tab === 'Downloads' ? (
        <div className="library-tools">
          <label className="library-sort-control">
            <span>Sort by</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="recent">Recently added</option>
              <option value="name">Name</option>
            </select>
          </label>
          <div className="library-view-toggle" aria-label="Collection layout">
            <button
              className="library-view-button"
              aria-label="List view"
              aria-pressed={view === 'list'}
              onClick={() => setView('list')}
            >
              <Icon icon={ListBullets} size={19} />
            </button>
            <button
              className="library-view-button"
              aria-label="Grid view"
              aria-pressed={view === 'grid'}
              onClick={() => setView('grid')}
            >
              <Icon icon={SquaresFour} size={19} />
            </button>
          </div>
        </div>
      ) : null}
      {!online && tab !== 'Downloads' ? (
        <EmptyState
          title="Needs a connection"
          sentence="Connect to the internet to open this part of your library."
          action={
            <button className="btn btn-primary" onClick={() => setTab('Downloads')}>
              Open Downloads
            </button>
          }
        />
      ) : null}
      {message ? <p role="status">{message}</p> : null}
      {online && tab === 'Playlists' ? (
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
      ) : null}
      {online && tab === 'Favourites' ? (
        favoriteTracks.length ? (
          <TrackRows tracks={favoriteTracks} source="Favourites" />
        ) : (
          <EmptyState
            title="No favourites yet"
            sentence="Tap the heart on a song to keep it close."
          />
        )
      ) : null}
      {tab === 'Downloads' ? (
        <section>
          <div className="storage-meter">
            <strong>Storage used</strong>
            <span>{(used / 1024 / 1024).toFixed(1)} MB</span>
            <progress
              max={250 * 1024 * 1024}
              value={Math.min(used, 250 * 1024 * 1024)}
              aria-label="Offline storage used"
            />
          </div>
          {downloads.length ? (
            <>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  if (window.confirm('Remove all downloaded songs from this device?')) {
                    void Promise.all(downloads.map((item) => removeOffline(item.id))).then(
                      async () => {
                        setDownloads([]);
                        setUsed(await offlineUsage());
                      },
                    );
                  }
                }}
              >
                Remove all
              </button>
              <div className={`track-list ${view === 'grid' ? 'library-grid' : ''}`}>
                {downloads.map((item) => {
                  const track = offlineTrack(item);
                  return (
                    <div className="track-row" key={item.id}>
                      <button
                        className="track-row-main"
                        onClick={() =>
                          void player.playTrack(track, downloads.map(offlineTrack), 'Downloads')
                        }
                      >
                        <Image
                          src={cdnAsset(item.coverUrl ?? '/illustrations/cover-fallback.svg')}
                          alt=""
                          width={48}
                          height={48}
                          unoptimized
                        />
                        <span>
                          <strong>{item.title}</strong>
                          <small>{item.artist}</small>
                        </span>
                      </button>
                      <button
                        className="btn btn-secondary"
                        onClick={() => void deleteDownload(item.id)}
                      >
                        Remove
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <EmptyState
              title="No downloads yet"
              sentence="Save songs to listen when you’re offline."
            />
          )}
        </section>
      ) : null}
      {online && tab === 'History' ? (
        historyTracks.length ? (
          <>
            <div className="page-heading">
              <span>Recently played</span>
              <button className="btn btn-secondary" onClick={() => void clearHistory()}>
                Clear history
              </button>
            </div>
            <TrackRows tracks={historyTracks} source="History" />
          </>
        ) : (
          <EmptyState
            title="Nothing played yet"
            sentence="Songs you listen to will show up here."
          />
        )
      ) : null}
      {tab !== 'Downloads' && tab !== 'Playlists' ? null : null}
      {tab === 'Playlists' && favoriteTracks.length ? (
        <div className="library-secondary">
          <h2>Favourites</h2>
          <TrackRows tracks={favoriteTracks.slice(0, 5)} source="Favourites" />
        </div>
      ) : null}
      <footer className="library-settings-link">
        <Link href="/profile">Profile and settings</Link>
      </footer>
    </main>
