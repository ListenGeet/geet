/* eslint-disable */
// @ts-nocheck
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
          {me?.role === 'admin' ? <Link href="/upload">Upload a song</Link> : null}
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
