/* eslint-disable */
// @ts-nocheck
      <form className="assistant-composer" onSubmit={submit}>
        <label className="sr-only" htmlFor="assistant-input">
          Ask for a song, mood or playlist
        </label>
        <input
          id="assistant-input"
          value={input}
          maxLength={500}
          placeholder="Ask for a song, mood or playlist"
          onChange={(event) => setInput(event.target.value)}
          disabled={busy || remaining === 0}
        />
        <span className="assistant-char-count">{input.length}/500</span>
        <button
          type="submit"
          className="assistant-send"
          aria-label="Send question"
          disabled={!input.trim() || busy || remaining === 0}
        >
          <Icon icon={ArrowUp} size={21} />
        </button>
      </form>
