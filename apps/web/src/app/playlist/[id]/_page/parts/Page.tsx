/* eslint-disable */
// @ts-nocheck
    <main className="page playlist-page">
      {playlist.visibility === 'public' ? (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'MusicPlaylist',
            name: playlist.name,
            numTracks: playlist.tracks.length,
            url,
            track: playlist.tracks.map((track) => ({
              '@type': 'MusicRecording',
              name: track.title,
              byArtist: { '@type': 'MusicGroup', name: track.artist },
              url: `https://listengeet.com/t/${encodeURIComponent(track.id)}`,
            })),
          }}
        />
      ) : null}
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://listengeet.com' },
            { '@type': 'ListItem', position: 2, name: playlist.name, item: url },
          ],
        }}
      />
      <nav className="seo-breadcrumbs" aria-label="Breadcrumb">
        <ol>
          <li>
            <Link href="/">Home</Link>
          </li>
          <li aria-current="page">{playlist.name}</li>
        </ol>
      </nav>
      <header className="playlist-banner">
        <div className="playlist-banner-copy">
          <span>PLAYLIST</span>
          <h1>{playlist.name}</h1>
          <p>{playlist.tracks.length} songs</p>
          <Link className="btn btn-secondary" href={`/playlist/${encodeURIComponent(id)}?edit=1`}>
            Edit playlist
          </Link>
        </div>
      </header>
      <ol className="track-list">
        {playlist.tracks.map((track) => (
          <li className="track-row" key={track.id}>
            <Link href={`/t/${encodeURIComponent(track.id)}`}>
              <strong>{track.title}</strong>
              <small>{track.artist}</small>
            </Link>
          </li>
        ))}
      </ol>
    </main>
