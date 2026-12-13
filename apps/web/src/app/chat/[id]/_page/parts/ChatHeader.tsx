/* eslint-disable */
// @ts-nocheck
      <header className="chat-header">
        <button
          type="button"
          className="btn-icon"
          aria-label="Back to messages"
          onClick={() => router.push('/chat')}
        >
          <Icon icon={ArrowLeft} size={20} />
        </button>

        {conversation?.participant.avatarUrl ? (
          <img
            src={conversation.participant.avatarUrl}
            alt=""
            className="avatar-32"
            width={32}
            height={32}
          />
        ) : (
          <div className="avatar-fallback-32">{friendName[0]?.toUpperCase()}</div>
        )}

        <div className="chat-header-info">
          <strong>{friendName}</strong>
          <span className="chat-status-line">{isTypingRemote ? 'Typing…' : 'Active'}</span>
        </div>

        <div className="chat-header-actions">
          <button
            type="button"
            className="btn-icon"
            aria-label="Start a jam"
            onClick={handleStartJam}
          >
            <Icon icon={UsersThree} size={20} />
          </button>
          <button
            type="button"
            className="btn-icon"
            aria-label="Options"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Icon icon={DotsThreeVertical} size={20} />
          </button>
        </div>

        {menuOpen && (
          <div className="menu-popover" onClick={() => setMenuOpen(false)}>
            <button type="button" className="menu-item" onClick={handleRemoveFriend}>
              Remove friend
            </button>
            <button type="button" className="menu-item danger" onClick={handleBlockFriend}>
              Block
            </button>
          </div>
        )}
      </header>
