/* eslint-disable */
// @ts-nocheck
      <div className="artist-actions">
        <button
          className="play-control play-control-large"
          aria-label={`Play ${data.name}`}
          onClick={() =>
            data.tracks[0] && void player.playTrack(data.tracks[0], data.tracks, data.name)
          }
        >
          <Icon icon={Play} size={28} />
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => {
            if (data.tracks[0])
              void player.playTrack(
                data.tracks[Math.floor(Math.random() * data.tracks.length)]!,
                data.tracks,
                data.name,
              );
          }}
        >
          <Icon icon={Shuffle} size={18} /> Shuffle
        </button>
        <button
          className="btn btn-secondary"
          disabled={status !== 'guest'}
          title="Favourites arrive in a later phase."
          onClick={() => player.openGate('favourite')}
        >
          Add to favourite artists
        </button>
        <button
          className="btn-icon"
          aria-label="Copy artist link"
          onClick={() => {
            void navigator.clipboard?.writeText(location.href).then(() => setCopied(true));
          }}
        >
          <Icon icon={CopySimple} />
        </button>
        {copied ? <small role="status">Link copied</small> : null}
      </div>
