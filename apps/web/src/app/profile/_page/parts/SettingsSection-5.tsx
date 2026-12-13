/* eslint-disable */
// @ts-nocheck
      <section className="settings-section" id="devices">
        <h2>Signed-in devices</h2>
        <div className="devices-list">
          {devices.map((d) => (
            <div key={d.id} className="device-row flex-between">
              <div>
                <strong>{d.label ?? 'Browser'}</strong>
                {d.isCurrent && <span className="this-device-badge">This device</span>}
                <p className="device-sub">
                  {[d.city, d.country].filter(Boolean).join(', ') || 'Unknown location'} ·{' '}
                  {d.isCurrent
                    ? 'active now'
                    : `last seen ${new Date(d.lastSeen).toLocaleDateString()}`}
                </p>
              </div>
            </div>
          ))}
        </div>
        {devices.length > 1 && (
          <button
            type="button"
            className="btn btn-secondary btn-block"
            disabled={working}
            onClick={handleSignOutOthers}
            style={{ marginTop: 12 }}
          >
            Sign out all other devices
          </button>
        )}
      </section>
