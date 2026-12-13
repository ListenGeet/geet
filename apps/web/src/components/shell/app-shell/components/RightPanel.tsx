/* eslint-disable */
// @ts-nocheck
function RightPanel({
  tab,
  setTab,
  close,
}: {
  tab: string;
  setTab: (tab: string) => void;
  close: () => void;
}) {
  const player = usePlayer();
  return (
    <aside className="right-panel">
      <div className="right-panel-tabs">
        <button className={tab === 'now' ? 'right-tab-active' : ''} onClick={() => setTab('now')}>
          Now playing
        </button>
        <button
          className={tab === 'queue' ? 'right-tab-active' : ''}
          onClick={() => setTab('queue')}
        >
          Queue
        </button>
        <button
          className={tab === 'friends' ? 'right-tab-active' : ''}
          onClick={() => setTab('friends')}
        >
          Friends
        </button>
        <button className="btn-icon" aria-label="Close panel" onClick={close}>
          ×
        </button>
      </div>
      {tab === 'queue' ? (
        <div className="right-panel-content">
          <h2>Queue</h2>
          {player.track ? (
            <p>
              {player.track.title}
              <br />
              <span>{player.track.artist}</span>
            </p>
          ) : (
            <p>Play a song to see what's next.</p>
          )}
        </div>
      ) : tab === 'friends' ? (
        <div className="right-panel-content">
          <h2>Friends</h2>
          <p>Nobody's listening right now.</p>
        </div>
      ) : (
        <div className="right-panel-content">
          {player.track ? (
            <>
              <img
                src={cdnAsset(player.track.coverUrl ?? '/illustrations/cover-fallback.svg')}
                alt={`${player.track.album || player.track.title} cover`}
              />
              <h2>{player.track.title}</h2>
              <p>{player.track.artist}</p>
              <button className="btn-secondary" onClick={() => void player.showLyrics()}>
                Open lyrics
              </button>
            </>
          ) : (
            <p>Nothing is playing.</p>
          )}
        </div>
      )}
    </aside>
  );
}
