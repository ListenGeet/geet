/* eslint-disable */
// @ts-nocheck
export function TrackRows({
  tracks,
  source = 'Search',
  ranked = false,
  onSelect,
}: {
  tracks: Track[];
  source?: string;
  ranked?: boolean;
  onSelect?: () => void;
}) {
  const player = usePlayer();
  return (
    <div className="track-list">
      {tracks.map((track, index) => (
        <div
          className={`track-row ${player.track?.id === track.id ? 'track-row-current' : ''}`}
          key={track.id}
        >
          {ranked ? <span className="track-rank">{index + 1}</span> : null}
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
                <Link
                  href={`/artist/${encodeURIComponent(track.artists?.[0]?.id ?? track.artist)}`}
                >
                  {track.artist}
                </Link>
                {player.isPreview && player.track?.id === track.id ? ' · Preview' : ''}
              </small>
            </span>
          </div>
          <button
            className="track-play"
            aria-label={`Play ${track.title}`}
            onClick={() => {
              onSelect?.();
              void player.playTrack(track, tracks, source);
            }}
          >
            <Icon icon={Play} size={20} />
          </button>
          <FavoriteButton track={track} onGuestClick={() => player.openGate('favourite')} />
        </div>
      ))}
    </div>
  );
}
