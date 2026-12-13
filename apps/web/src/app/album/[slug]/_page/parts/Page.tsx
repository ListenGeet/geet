/* eslint-disable */
// @ts-nocheck
    <main className="page">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'MusicAlbum',
          name: album.title,
          byArtist: { '@type': 'MusicGroup', name: album.artist },
          numTracks: album.tracks.length,
          track: album.tracks.map((track, index) => ({
            '@type': 'MusicRecording',
            position: index + 1,
            name: track.title,
            url: `https://listengeet.com/t/${encodeURIComponent(track.id)}`,
          })),
          url,
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://listengeet.com' },
            { '@type': 'ListItem', position: 2, name: album.title, item: url },
          ],
        }}
      />
      <nav className="seo-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link> / {album.title}
      </nav>
      <h1>{album.title}</h1>
      <p>
        Album by <Link href={`/artist/${encodeURIComponent(album.artist)}`}>{album.artist}</Link>
      </p>
      <ol>
        {album.tracks.map((track) => (
          <li key={track.id}>
            <Link href={`/t/${encodeURIComponent(track.id)}`}>{track.title}</Link>
          </li>
        ))}
      </ol>
    </main>
