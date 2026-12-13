/* eslint-disable */
// @ts-nocheck
      <footer className="chat-composer">
        <button
          type="button"
          className="btn-icon"
          aria-label="Share a song"
          onClick={() => setTrackPickerOpen(true)}
        >
          <Icon icon={MusicNote} size={22} />
        </button>

        <textarea
          className="composer-textarea"
          placeholder="Message"
          rows={1}
          maxLength={1000}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            handleBroadcastTyping();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void handleSendText();
            }
          }}
        />

        {text.length >= 900 && <span className="composer-counter">{1000 - text.length}</span>}

        <button
          type="button"
          className="btn-send-round"
          disabled={!text.trim() || sending}
          aria-label="Send message"
          onClick={handleSendText}
        >
          {sending ? <Equalizer /> : <Icon icon={ArrowUp} size={20} />}
        </button>
      </footer>
