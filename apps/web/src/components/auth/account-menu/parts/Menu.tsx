/* eslint-disable */
// @ts-nocheck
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
