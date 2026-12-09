import Link from 'next/link';
import { BrandLink } from './BrandMark';
import { GuideIcon } from './GuideIcon';
import { SearchButton } from './SearchButton';

export function SiteHeader() {
  return (
    <header className="site-header">
      <BrandLink />
      <nav className="site-nav" aria-label="Main navigation">
        <Link className="site-nav-link" href="/docs/getting-started">
          Guides
        </Link>
        <Link className="site-nav-link" href="/help">
          Help
        </Link>
        <SearchButton compact />
        <a className="button-primary" href="https://listengeet.com" rel="noreferrer">
          Open Geet <GuideIcon name="arrow" />
        </a>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <span>Geet · Music sounds better together.</span>
      <nav aria-label="Footer navigation">
        <Link href="/docs/getting-started">Guides</Link>
        <Link href="/help/faq">FAQ</Link>
        <Link href="/help/troubleshooting">Troubleshooting</Link>
        <a href="https://listengeet.com/privacy" rel="noreferrer">
          Privacy
        </a>
      </nav>
    </footer>
  );
}
