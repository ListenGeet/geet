/* eslint-disable */
// @ts-nocheck
        <div className="jam-scrubber-section">
          <div
            className={`bar-scrubber ${!canControl ? 'scrubber-locked' : ''}`}
            role="slider"
            aria-label="Song progress"
            aria-disabled={!canControl || totalSec <= 0}
            aria-valuemin={0}
            aria-valuemax={Math.floor(totalSec)}
            aria-valuenow={Math.min(Math.floor(currentSec), Math.floor(totalSec))}
            aria-valuetext={`${formatJamTime(currentSec)} of ${formatJamTime(totalSec)}`}
            tabIndex={canControl && totalSec > 0 ? 0 : -1}
            onClick={(event) => {
              if (!canControl || totalSec <= 0) return;
              const bounds = event.currentTarget.getBoundingClientRect();
              if (bounds.width <= 0) return;
              const ratio = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
              void handleSeek(ratio * totalSec);
            }}
            onKeyDown={(event) => {
              if (!canControl || totalSec <= 0) return;
              const step = event.shiftKey ? 10 : 5;
              if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
                event.preventDefault();
                void handleSeek(Math.max(0, currentSec - step));
              } else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
                event.preventDefault();
                void handleSeek(Math.min(totalSec, currentSec + step));
              } else if (event.key === 'Home') {
                event.preventDefault();
                void handleSeek(0);
              } else if (event.key === 'End') {
                event.preventDefault();
                void handleSeek(totalSec);
              }
            }}
          >
            {waveform.map((height, i) => {
              const barRatio = i / 64;
              const isPlayed = barRatio <= progressRatio;
              return (
                <span
                  key={i}
                  className={`scrubber-bar ${isPlayed ? 'bar-played' : 'bar-unplayed'}`}
                  style={{ height: `${Math.max(4, height)}px` }}
                />
              );
            })}
          </div>

          <div className="jam-time-row" aria-hidden="true">
            <span>{formatJamTime(currentSec)}</span>
            <span>{formatJamTime(totalSec)}</span>
          </div>

          {!canControl && (
            <div className="lock-indicator">
              <Icon icon={Lock} size={14} />
              <span>Playback controlled by the host</span>
            </div>
          )}
        </div>
