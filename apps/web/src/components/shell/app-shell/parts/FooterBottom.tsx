/* eslint-disable */
// @ts-nocheck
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
