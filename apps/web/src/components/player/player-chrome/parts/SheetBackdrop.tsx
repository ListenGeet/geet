/* eslint-disable */
// @ts-nocheck
        <div className="sheet-backdrop" role="presentation" onClick={() => player.showQueue(false)}>
          <section
            className="queue-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Queue"
            onClick={(event) => event.stopPropagation()}
          >
            <header>
              <h2>Queue</h2>
              <button
                className="btn-icon"
                aria-label="Close queue"
                onClick={() => player.showQueue(false)}
              >
                <Icon icon={X} />
              </button>
            </header>
            <p className="queue-section-label">Now playing</p>
            <QueueTrack track={track} active />
            <p className="queue-section-label">Next in queue</p>
            {player.queue.slice(player.index + 1).map((item) => (
              <QueueTrack
                track={item}
                key={item.id}
                onClick={() => void player.playTrack(item, player.queue, player.source)}
              />
            ))}
            {player.queue.length <= player.index + 1 && (
              <p className="queue-empty">The queue is empty</p>
            )}
          </section>
        </div>
