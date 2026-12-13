/* eslint-disable */
// @ts-nocheck
        <section className="jam-queue-section jam-room-sidebar" aria-label="Jam queue">
          <div className="queue-header">
            <div>
              <span className="jam-sidebar-kicker">THE ROOM QUEUE</span>
              <h3>Up next</h3>
            </div>
            <span className="jam-queue-count">{jam.queue.length}</span>
          </div>
          <button
            type="button"
            className="btn btn-secondary jam-add-songs-button"
            onClick={() => setAddSongSheetOpen(true)}
          >
            <Icon icon={Plus} size={17} />
            <span>Add songs</span>
          </button>

          <div className="jam-queue-list">
            {jam.queue.length === 0 ? (
              <div className="jam-queue-empty">
                <p>The queue is clear.</p>
                <span>Add a song and everyone can listen together.</span>
              </div>
            ) : (
              jam.queue.map((item, index) => (
                <div key={item.id} className="jam-queue-row">
                  <span className="jam-queue-index">{String(index + 1).padStart(2, '0')}</span>
                  <img
                    src={item.track.coverUrl}
                    alt=""
                    className="queue-cover"
                    width={44}
                    height={44}
                  />
                  <div className="queue-item-info">
                    <strong>{item.track.title}</strong>
                    <p>{item.track.artist}</p>
                    <span>
                      Added by {item.addedBy?.displayName ?? item.addedBy?.username ?? 'a member'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
