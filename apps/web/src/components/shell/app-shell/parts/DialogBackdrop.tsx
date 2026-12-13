/* eslint-disable */
// @ts-nocheck
        <div className="dialog-backdrop" onClick={() => setShortcutOpen(false)}>
          <section
            className="shortcuts-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Keyboard shortcuts"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="btn-icon dialog-close"
              aria-label="Close"
              onClick={() => setShortcutOpen(false)}
            >
              ×
            </button>
            <h2>Keyboard shortcuts</h2>
            <p>
              <kbd>Space</kbd> Play or pause
            </p>
            <p>
              <kbd>←</kbd> <kbd>→</kbd> Seek 5 seconds
            </p>
            <p>
              <kbd>Shift</kbd> + arrow Previous or next
            </p>
            <p>
              <kbd>M</kbd> Mute · <kbd>/</kbd> Search · <kbd>Q</kbd> Queue
            </p>
          </section>
        </div>
