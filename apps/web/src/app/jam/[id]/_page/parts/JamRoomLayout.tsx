/* eslint-disable */
// @ts-nocheck
      <div className="jam-room-layout">
        {/* 2. Members row */}
        <button
          type="button"
          className="jam-members-strip"
          aria-expanded={membersSheetOpen}
          onClick={() => setMembersSheetOpen(true)}
        >
          <span className="overlapping-avatars" aria-hidden="true">
            {jam.members.slice(0, 5).map((m) => (
              <span key={m.profileId} className="member-avatar-wrap">
                {m.user.avatarUrl ? (
                  <img
                    src={m.user.avatarUrl}
                    alt=""
                    className="avatar-40-border"
                    width={40}
                    height={40}
                  />
                ) : (
                  <span className="avatar-fallback-40-border">
                    {(m.user.displayName ?? m.user.username ?? 'M')[0]?.toUpperCase()}
                  </span>
                )}
                {m.isHost && (
                  <span className="crown-badge" aria-label="Host">
                    <Icon icon={Crown} size={12} on />
                  </span>
                )}
              </span>
            ))}
            {jam.members.length > 5 && (
              <span className="avatar-extra-count">+{jam.members.length - 5}</span>
            )}
          </span>
          <span className="members-count-label">
            <strong>{jam.members.length} listening</strong>
            <span>View members</span>
          </span>
        </button>

        {/* 3. Cover and Meta */}
        <div className="jam-cover-container">
          <div className="jam-artwork-wrap">
            <img
              src={cdnAsset(currentSong?.coverUrl ?? '/illustrations/cover-fallback.svg')}
              alt=""
              className="jam-cover-320"
              width={320}
              height={320}
            />
            {jam.isPlaying && currentSong && (
              <span className="jam-cover-playing-label">
                <span aria-hidden="true" />
                PLAYING TOGETHER
              </span>
            )}
          </div>
          <div className="jam-track-meta">
            <span className="jam-now-playing-label">NOW PLAYING</span>
            <h2>{currentSong?.title ?? 'Choose a song for the room'}</h2>
            <p>{currentSong?.artist ?? 'Add a song to the queue to get started.'}</p>
          </div>
        </div>

        {/* 4. Bar scrubber */}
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

        {/* 5. Transport Controls */}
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

        {localNeedsPlayback && (
          <p className="jam-local-playback-hint" role="status">
            Tap play to hear the jam on this device.
          </p>
        )}

        {/* 6. Invite Button */}
        <div className="jam-invite-strip">
          <button
            type="button"
            className="btn btn-secondary btn-block"
            onClick={() => setInviteSheetOpen(true)}
          >
            <Icon icon={UserPlus} size={18} />
            <span>Invite friends</span>
          </button>
        </div>

        {/* 7. Up Next Queue */}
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
      </div>
