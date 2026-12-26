import { cdnAsset } from '@/lib/cdn';
import { authNotoSans } from '@/app/fonts';
import Link from 'next/link';
import type { ReactNode } from 'react';

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className={`auth ${authNotoSans.className} ${authNotoSans.variable}`}>
      <section className="auth-brand" aria-label="ListenGeet">
        <img src={cdnAsset('/brand/geet-wordmark-white-bars.png')} width={1168} height={381} alt="Geet" className="auth-logo" />
        <div className="auth-hero-copy">
          <h2>Music sounds better<br />together</h2>
          <p>Listen to the same song as your friends, at the same moment.</p>
        </div>
        <div className="auth-listening-card auth-listening-one"><span className="auth-avatar">A</span><span>Aarav &middot; Listening to Blinding Lights</span><span className="auth-flame" aria-label="trending">🔥</span></div>
        <div className="auth-listening-card auth-listening-two"><span className="auth-avatar-stack"><i>P</i><i>K</i><i>+4</i></span><span>Priya, Kabir &amp; 4 others listening</span><span className="auth-mini-wave" aria-hidden="true"><i /><i /><i /><i /></span></div>
        <div className="auth-wave" aria-hidden="true">{[10, 16, 25, 12, 32, 19, 11, 24, 15, 29, 13, 21, 34, 16, 10, 23, 14, 28, 17, 11, 21, 31, 13, 25, 16, 10, 22, 14, 29, 12].map((height, index) => <i key={index} style={{ height: `calc(${height} * var(--u))` }} />)}</div>
      </section>
      <section className="auth-form">
        <div className="auth-column">
          <div className="auth-mobile-logo"><img src={cdnAsset('/brand/geet-wordmark-white-bars.png')} width={1168} height={381} alt="Geet" /></div>
          {children}
          <div className="auth-divider-line" aria-hidden="true" />
          <Link href="/" className="auth-guest">Listen as a guest</Link>
          <p className="auth-legal">By continuing you agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy</Link>.</p>
        </div>
      </section>
    </main>
  );
}
