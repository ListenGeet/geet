/* eslint-disable */
// @ts-nocheck
function UpNext() {
  const player = usePlayer();
  const next = player.queue.slice(player.index + 1, player.index + 2);
  return (
    <section className="fullplayer-upnext" aria-label="Up next">
      <span className="discovery-label">Up next</span>
      {next.length ? (
        next.map((track) => (
          <button
            className="upnext-track"
            key={track.id}
            onClick={() => void player.playTrack(track, player.queue, player.source)}
          >
            <Cover track={track} size={40} />
            <span>
              <strong>{track.title}</strong>
              <small>{track.artist}</small>
            </span>
          </button>
        ))
      ) : (
        <p className="upnext-empty">No more songs in the queue.</p>
      )}
    </section>
  );
}
