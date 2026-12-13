/* eslint-disable */
// @ts-nocheck
        <div
          className="player-status"
          role="status"
          onClick={() => {
            setActionMessage('');
            setDownloadProgress(null);
          }}
        >
          {downloadProgress !== null && downloadProgress < 100 ? (
            <svg
              className="download-ring"
              viewBox="0 0 24 24"
              role="img"
              aria-label={`${downloadProgress}%`}
            >
              <circle className="download-ring-track" cx="12" cy="12" r="9" />
              <circle
                className="download-ring-value"
                cx="12"
                cy="12"
                r="9"
                strokeDasharray="56.55"
                strokeDashoffset={56.55 * (1 - downloadProgress / 100)}
              />
            </svg>
          ) : null}
          {actionMessage}
        </div>
