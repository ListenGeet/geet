/* eslint-disable */
// @ts-nocheck
      <header className="playlist-banner">
        <div className="playlist-banner-art" aria-hidden="true">
          {(tracks.length ? tracks.slice(0, 4) : [null]).map((track, index) => (
            <Image
              key={track?.id ?? `fallback-${index}`}
              src={cdnAsset(track?.coverUrl ?? '/illustrations/cover-fallback.svg')}
              alt=""
              width={180}
              height={180}
              unoptimized
            />
          ))}
        </div>
        <div className="playlist-banner-copy">
          <span>{playlist.kind === 'daily_mix' ? 'DAILY MIX' : 'PLAYLIST'}</span>
          <h1>{playlist.name}</h1>
          <p>{tracks.length} songs</p>
          <div className="playlist-banner-actions">
            <button
              className="play-control play-control-large"
              type="button"
              aria-label={`Play ${playlist.name}`}
              disabled={!tracks.length}
              onClick={() => {
                const first = tracks[0];
                if (first) void player.playTrack(first, tracks, playlist.name);
              }}
            >
              <Icon icon={Play} size={26} />
            </button>
            {playlist.kind === 'user' ? (
              <>
                <label className="playlist-visibility">
                  Sharing
                  <select
                    aria-label="Playlist visibility"
                    value={playlist.visibility ?? 'private'}
                    onChange={async (event) => {
                      const visibility = event.target.value as 'private' | 'unlisted' | 'public';
                      try {
                        await api('/api/playlists', { method: 'PATCH', body: { id, visibility } });
                        setPlaylist((current) => (current ? { ...current, visibility } : current));
                      } catch {
                        setMessage('Could not update playlist sharing.');
                      }
                    }}
                  >
                    <option value="private">Private</option>
                    <option value="unlisted">Unlisted</option>
                    <option value="public">Public</option>
                  </select>
                </label>
                {(playlist.visibility ?? 'private') !== 'private' ? (
                  <button
                    className="btn btn-secondary"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          `${window.location.origin}/playlist/${encodeURIComponent(id)}`,
                        );
                        setMessage('Playlist link copied.');
                      } catch {
                        setMessage('Could not copy the playlist link.');
                      }
                    }}
                  >
                    Copy link
                  </button>
                ) : null}
                <button className="btn btn-secondary" onClick={() => void rename()}>
                  Rename
                </button>
                <button className="btn btn-secondary" onClick={() => void deleteList()}>
                  Delete
                </button>
              </>
            ) : null}
          </div>
        </div>
      </header>
