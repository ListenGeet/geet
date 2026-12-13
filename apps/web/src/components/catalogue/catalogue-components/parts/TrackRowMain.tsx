/* eslint-disable */
// @ts-nocheck
          <div className="track-row-main">
            <Image
              src={cdnAsset(track.coverUrl ?? '/illustrations/cover-fallback.svg')}
              alt={`${track.album || track.title} cover`}
              width={48}
              height={48}
              unoptimized
              onError={(event) => {
                event.currentTarget.src = cdnAsset('/illustrations/cover-fallback.svg');
              }}
            />
            <span>
              <button
                className="track-title-button"
                onClick={() => {
                  onSelect?.();
                  void player.playTrack(track, tracks, source);
                }}
              >
                <strong>{track.title}</strong>
              </button>
              <small>
                <Link href={`/artist/${encodeURIComponent(track.artist)}`}>{track.artist}</Link>
                {player.isPreview && player.track?.id === track.id ? ' · Preview' : ''}
              </small>
            </span>
          </div>
