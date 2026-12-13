/* eslint-disable */
// @ts-nocheck
function NavItems({
  mode,
  unreadFriends = 0,
}: {
  mode: 'bottom' | 'rail' | 'side';
  unreadFriends?: number;
}) {
  const pathname = usePathname();
  const { t } = useLocale();
  return (
    <nav className={`shell-nav shell-nav-${mode}`} aria-label="Main navigation">
      {tabs.map(({ href, key, Icon: Glyph }) => {
        const active = activePath(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            prefetch={false}
            className={`nav-item ${active ? 'nav-active' : ''}`}
            aria-current={active ? 'page' : undefined}
            onClick={(event) => {
              if (active && href === '/') {
                event.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          >
            {key === 'ask' ? (
              <AskTab active={active} label={t(key)} />
            ) : (
              <span className="tab-icon">
                <Icon icon={Glyph} on={active} />
                {key === 'friends' && unreadFriends > 0 ? (
                  <span className="nav-badge" aria-label={`${unreadFriends} unread`}>
                    {unreadFriends > 9 ? '9+' : unreadFriends}
                  </span>
                ) : null}
                {active ? <span className="active-tab-bar" /> : null}
              </span>
            )}
            <span className="nav-label">{t(key)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
