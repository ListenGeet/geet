/* eslint-disable */
// @ts-nocheck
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
