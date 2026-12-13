/* eslint-disable */
// @ts-nocheck
      <section className="upload-list">
        <h2>Your uploads</h2>
        {uploads.length ? (
          <div className="track-list">
            {uploads.map((item) => (
              <div className="track-row" key={item.id}>
                <span className="track-row-main">
                  <strong>{item.title}</strong>
                  <small>{item.artist}</small>
                </span>
                <span>
                  {item.status === 'failed'
                    ? `Failed · ${item.error ?? 'Try again.'}`
                    : item.status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p>No uploads yet.</p>
        )}
      </section>
