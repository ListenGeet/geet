/* eslint-disable */
// @ts-nocheck
                <div
                  key={f.id}
                  className={`suggest-friend-row ${selected ? 'suggest-selected' : ''}`}
                  onClick={() => toggleSelect(f.id)}
                >
                  {f.avatarUrl ? (
                    <img src={f.avatarUrl} alt="" className="avatar-sm" width={36} height={36} />
                  ) : (
                    <div className="avatar-fallback-sm">{name[0]?.toUpperCase()}</div>
                  )}
                  <div className="suggest-friend-info">
                    <strong>{name}</strong>
                    {f.username && <span>@{f.username}</span>}
                  </div>
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggleSelect(f.id)}
                    aria-label={`Select ${name}`}
                  />
                </div>
