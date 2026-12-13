/* eslint-disable */
// @ts-nocheck
    <form className="report-form" onSubmit={submit}>
      <label>
        Report type
        <select
          value={kind}
          onChange={(event) => setKind(event.target.value as 'song' | 'copyright')}
        >
          <option value="copyright">Copyright and takedown</option>
          <option value="song">Song information or content</option>
        </select>
      </label>
      <label>
        Reason
        <select value={reason} onChange={(event) => setReason(event.target.value)}>
          {reasons.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </label>
      {kind === 'copyright' ? (
        <>
          <label>
            Your contact email
            <input
              required
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={254}
            />
          </label>
          <label>
            Copyrighted work
            <input
              required
              value={work}
              onChange={(event) => setWork(event.target.value)}
              maxLength={200}
            />
          </label>
          <label className="report-check">
            <input
              required
              type="checkbox"
              checked={statement}
              onChange={(event) => setStatement(event.target.checked)}
            />
            I have a good-faith belief the use is unauthorised and the information is accurate.
          </label>
        </>
      ) : null}
      <label>
        Details
        <textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} />
      </label>
      <button className="btn btn-primary" disabled={busy}>
        {busy ? 'Sending…' : 'Send report'}
      </button>
      <p role="status" aria-live="polite">
        {status}
      </p>
    </form>
