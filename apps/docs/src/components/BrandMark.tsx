import Link from 'next/link';

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`brand-lockup${compact ? ' brand-lockup--compact' : ''}`}>
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 28 28" fill="none">
          <rect x="3" y="10" width="3" height="8" rx="1.5" fill="currentColor" />
          <rect x="8" y="6" width="3" height="16" rx="1.5" fill="currentColor" />
          <rect x="13" y="3" width="3" height="22" rx="1.5" fill="currentColor" />
          <rect x="18" y="7" width="3" height="14" rx="1.5" fill="currentColor" />
          <rect x="23" y="10" width="3" height="8" rx="1.5" fill="currentColor" />
        </svg>
      </span>
      <span className="brand-copy">
        <span className="brand-name">Geet</span>
        {!compact ? <span className="brand-caption">Guides &amp; help</span> : null}
      </span>
    </span>
  );
}

export function BrandLink({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="brand-link" aria-label="Geet guides home">
      <BrandMark compact={compact} />
    </Link>
  );
}
