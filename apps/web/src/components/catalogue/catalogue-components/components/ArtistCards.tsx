/* eslint-disable */
// @ts-nocheck
export function ArtistCards({
  artists,
}: {
  artists: {
    artist: string;
    artistId?: string;
    id?: string;
    artistKey?: string;
    key?: string;
    coverUrl?: string;
  }[];
}) {
  return (
    <div className="artist-cards">
      {artists.map((artist) => {
        const name = artist.artist;
        const key = artist.artistId ?? artist.id ?? artist.artistKey ?? artist.key ?? name;
        return (
          <Link className="artist-card" href={`/artist/${encodeURIComponent(key)}`} key={key}>
            <Image
              src={cdnAsset(artist.coverUrl ?? '/illustrations/cover-fallback.svg')}
              alt={`${name} artist image`}
              width={96}
              height={96}
              unoptimized
              onError={(event) => {
                event.currentTarget.src = cdnAsset('/illustrations/cover-fallback.svg');
              }}
            />
            <span>{name}</span>
          </Link>
        );
      })}
    </div>
  );
}
