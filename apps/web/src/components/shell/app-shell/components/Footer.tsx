/* eslint-disable */
// @ts-nocheck
function Footer() {
  const { t } = useLocale();
  const { me } = useMe();
  return (
    <footer className="site-footer">
      <div className="footer-columns">
        <div className="footer-brand">
          <img
            src={cdnAsset('/brand/geet-wordmark-white-bars.png')}
            alt="Geet"
            width={67}
            height={22}
          />
          <p>
            Music sounds <span>better together.</span>
          </p>
        </div>
        <div>
          <h2>Listen</h2>
          <Link href="/">Home</Link>
          <Link href="/search">Search</Link>
          <Link href="/download">Download Android app</Link>
          {me ? <Link href="/upload">Upload a song</Link> : null}
        </div>
        <div>
          <h2>Help</h2>
          <Link href="/copyright">Report a song</Link>
          <Link href="/copyright">Copyright and takedowns</Link>
          <a href="mailto:hello@listengeet.com">Contact</a>
        </div>
        <div>
          <h2>Legal and open source</h2>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/copyright">Licence</Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 Geet</span>
        <div className="footer-bottom-right">
          <nav className="footer-socials" aria-label="Social media">
            {socialProfiles.map(({ label, url }) => (
              <a
                className="footer-social-link"
                href={url}
                key={label}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                title={label}
              >
                <Icon icon={getSocialProfileIcon(label)} size={20} />
              </a>
            ))}
          </nav>
          <LanguageSwitcher />
        </div>
      </div>
      <span className="sr-only">{t('home')}</span>
    </footer>
  );
}
