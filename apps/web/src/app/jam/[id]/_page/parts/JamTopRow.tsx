/* eslint-disable */
// @ts-nocheck
      <header className="jam-top-row">
        <div className="jam-top-leading">
          <button
            type="button"
            className="btn-icon jam-collapse-button"
            aria-label="Minimize jam"
            onClick={() => router.push('/')}
          >
            <Icon icon={CaretDown} size={22} />
          </button>
          <div className="jam-room-heading">
            <span className="jam-caption">LISTEN TOGETHER</span>
            <strong>Jam room</strong>
          </div>
        </div>

        <div className="jam-header-actions">
          <span className={`jam-status-pill ${jam.isPlaying ? 'is-playing' : ''}`}>
            <span aria-hidden="true" />
            {jamNeedsQueueRecovery ? 'Starting' : jam.isPlaying ? 'Playing' : 'Paused'}
          </span>
          <button type="button" className="jam-code-badge" onClick={copyCode}>
            <span className="jam-caption">INVITE CODE</span>
            <span className="jam-code">{jam.code}</span>
            <span className="jam-copy-label">Copy</span>
          </button>
          <div className="jam-menu-wrap">
            <button
              type="button"
              className="btn-icon"
              aria-label="Jam options"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <Icon icon={DotsThreeVertical} size={22} />
            </button>
            {menuOpen && (
              <div className="jam-menu-popover" onClick={() => setMenuOpen(false)}>
                {isHost && (
                  <button type="button" className="menu-item" onClick={handleToggleControls}>
                    Control mode: {jam.controls === 'host' ? 'Host only' : 'Everyone'}
                  </button>
                )}
                <button type="button" className="menu-item" onClick={handleLeaveJam}>
                  Leave jam
                </button>
                {isHost && (
                  <button type="button" className="menu-item danger" onClick={handleEndJam}>
                    End jam
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>
