/* eslint-disable */
// @ts-nocheck
export function CoverCard({
  track,
  list,
  source = 'Home',
  priority = false,
}: {
  track: Track;
  list: Track[];
  source?: string;
  priority?: boolean;
}) {
  const player = usePlayer();
  return (
    <button className="cover-card" onClick={() => void player.playTrack(track, list, source)}>
      <span className="cover-card-image">
        <Image
          src={cdnAsset(track.coverUrl ?? '/illustrations/cover-fallback.svg')}
          alt={`${track.album || track.title} cover`}
          width={180}
          height={180}
          sizes="(max-width: 767px) 148px, 180px"
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          unoptimized
          onError={(event) => {
            event.currentTarget.src = cdnAsset('/illustrations/cover-fallback.svg');
          }}
        />
        <span className="cover-card-play">
          <Icon icon={Play} size={22} />
        </span>
      </span>
      <strong>{track.title}</strong>
      <small>{track.artist}</small>
    </button>
  );
}
