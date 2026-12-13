/* eslint-disable */
// @ts-nocheck
      <header className="friends-intro">
        <div>
          <span className="friends-eyebrow">BETTER TOGETHER</span>
          <h1>Your people</h1>
          <p>See what your friends are playing and share a song back.</p>
        </div>
        <div className="friends-intro-actions">
          <Link className="btn btn-secondary friends-jam-link" href="/jam">
            <Icon icon={UsersThree} size={18} />
            <span>Start a jam</span>
          </Link>
          <button
            type="button"
            className="btn btn-primary friends-add-button"
            onClick={() => setAddFriendOpen(true)}
          >
            <Icon icon={UserPlus} size={19} />
            <span>Add friend</span>
          </button>
        </div>
      </header>
