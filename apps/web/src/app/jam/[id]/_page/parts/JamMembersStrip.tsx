/* eslint-disable */
// @ts-nocheck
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
