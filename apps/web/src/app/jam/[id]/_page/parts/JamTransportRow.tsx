/* eslint-disable */
// @ts-nocheck
        <div className="jam-transport-row">
          <button
            type="button"
            className="jam-secondary-control"
            aria-label="Restart song"
            disabled={!canControl || totalSec <= 0}
            onClick={() => handleSeek(0)}
          >
            <Icon icon={SkipBack} size={22} />
          </button>

          <button
            type="button"
            className="btn-play-jam-72"
            aria-label={
              localNeedsPlayback
                ? 'Play jam audio on this device'
                : jamNeedsQueueRecovery
                  ? 'Start the next queued song'
                  : jam.isPlaying
                    ? 'Pause'
                    : 'Play'
            }
            disabled={!canControl && !localNeedsPlayback}
            style={{ opacity: canControl || localNeedsPlayback ? 1 : 0.4 }}
            onClick={handleTogglePlay}
          >
            <Icon
              icon={jam.isPlaying && !localNeedsPlayback && !jamNeedsQueueRecovery ? Pause : Play}
              size={32}
              on
            />
          </button>

          <button
            type="button"
            className="jam-secondary-control"
            aria-label="Play next song"
            disabled={!canControl || jam.queue.length === 0}
            onClick={handleSkipNext}
          >
            <Icon icon={SkipForward} size={22} />
          </button>
        </div>
