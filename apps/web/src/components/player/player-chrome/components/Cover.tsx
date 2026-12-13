/* eslint-disable */
// @ts-nocheck
function Cover({ track, size = 48 }: { track: Track; size?: number }) {
  return (
    <Image
      src={cdnAsset(track.coverUrl ?? '/illustrations/cover-fallback.svg')}
      alt={`${track.album || track.title} cover`}
      width={size}
      height={size}
      className="player-cover"
      unoptimized
      onError={(event) => {
        event.currentTarget.src = cdnAsset('/illustrations/cover-fallback.svg');
      }}
    />
  );
}
