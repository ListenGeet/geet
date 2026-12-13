/* eslint-disable */
// @ts-nocheck
        <div className="sheet-backdrop" role="presentation" onClick={() => setPlaylistOpen(false)}>
          <section
            className="queue-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Add to playlist"
            onClick={(event) => event.stopPropagation()}
          >
            <header>
              <h2>Add to playlist</h2>
              <button
                className="btn-icon"
                aria-label="Close"
                onClick={() => setPlaylistOpen(false)}
              >
                <Icon icon={X} />
              </button>
            </header>
            {playlists.length ? (
              playlists.map((item) => (
                <button
                  className="menu-item"
                  key={item.id}
                  onClick={() => void addToPlaylist(item.id)}
                >
                  {item.name}
                </button>
              ))
            ) : (
              <p>Create a playlist in Your Library first.</p>
            )}
            <Link href="/library">Open Library</Link>
          </section>
        </div>
