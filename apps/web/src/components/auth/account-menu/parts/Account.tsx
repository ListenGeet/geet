/* eslint-disable */
// @ts-nocheck
    <div className="account" ref={box}>
      <button
        type="button"
        className="avatar-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        onClick={() => setOpen((v) => !v)}
      >
        {me?.avatarUrl ? (
          <img src={me.avatarUrl} alt="" width={40} height={40} />
        ) : (
          <span>{name.trim().charAt(0).toUpperCase()}</span>
        )}
      </button>
      {open ? (
        <div className="menu" role="menu">
          <div className="menu-head">
            <strong>{name}</strong>
            {me?.username ? <span>@{me.username}</span> : null}
          </div>
          <Link
            href="/profile"
            role="menuitem"
            className="menu-item"
            onClick={() => setOpen(false)}
          >
            My account
          </Link>
          <button
            type="button"
            role="menuitem"
            className="menu-item"
            onClick={() => void signOut({ redirectUrl: '/' })}
          >
            Sign out
          </button>
        </div>
      ) : null}
    </div>
