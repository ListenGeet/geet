/* eslint-disable */
// @ts-nocheck
      <div className="track-list">
        {rows.map((row, index) =>
          row.tracks ? (
            <div
              className="track-row"
              key={row.track_id}
              draggable={playlist.kind === 'user'}
              onDragStart={() => setDragIndex(index)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => moveTo(index)}
              onTouchStart={(event) => {
                event.currentTarget.dataset.touchX = String(event.touches[0]?.clientX ?? 0);
              }}
              onTouchEnd={(event) => {
                const start = Number(event.currentTarget.dataset.touchX ?? 0);
                if (start - (event.changedTouches[0]?.clientX ?? start) > 80)
                  void remove(row.track_id);
              }}
            >
              <button
                className="track-row-main"
                onClick={() => void player.playTrack(row.tracks!, tracks, playlist.name)}
              >
                <Image
                  src={cdnAsset(row.tracks.coverUrl ?? '/illustrations/cover-fallback.svg')}
                  alt=""
                  width={48}
                  height={48}
                  unoptimized
                />
                <span>
                  <strong>{row.tracks.title}</strong>
                  <small>{row.tracks.artist}</small>
                </span>
              </button>
              {playlist.kind === 'user' ? (
                <div>
                  <button
                    className="btn btn-secondary"
                    aria-label="Move up"
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    ↑
                  </button>{' '}
                  <button
                    className="btn btn-secondary"
                    aria-label="Move down"
                    disabled={index === rows.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    ↓
                  </button>{' '}
                  <button className="btn btn-secondary" onClick={() => void remove(row.track_id)}>
                    Remove
                  </button>
                </div>
              ) : null}
            </div>
          ) : null,
        )}
      </div>
