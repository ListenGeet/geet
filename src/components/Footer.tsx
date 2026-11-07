'use client';

import Link from 'next/link';
import { Mail } from 'lucide-react';
import { LEGAL, LEGAL_LINKS } from '@/lib/legal';
import Wordmark from './layout/Wordmark';

const productLinks = [
  { href: '/', label: 'Home' },
  { href: '/search', label: 'Search' },
  { href: '/library', label: 'Your library' },
  { href: '/settings', label: 'Settings' },
];

export default function Footer() {
  return (
    <footer
      className="mt-16 border-t border-white/[.08] pt-8 pb-[calc(6rem+var(--safe-b))] md:pb-8"
      aria-label="Footer"
    >
      <div className="grid gap-8 sm:grid-cols-[minmax(0,1.4fr)_repeat(2,minmax(0,1fr))]">
        <div className="max-w-xs">
          <Link href="/" aria-label={`${LEGAL.service} home`} className="inline-block rounded-lg">
            <Wordmark className="w-[104px] h-auto" />
          </Link>
          <p className="mt-4 text-sm leading-6 text-dim">
            Free music for the moments you share. Listen together, discover new favourites, and keep your
            library close.
          </p>
        </div>

        <nav aria-label="Explore">
          <h2 className="text-xs font-bold uppercase tracking-[.14em] text-mist">Explore</h2>
          <ul className="mt-3 space-y-1">
            {productLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-10 items-center text-sm text-dim transition-colors hover:text-mist"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Help and legal">
          <h2 className="text-xs font-bold uppercase tracking-[.14em] text-mist">Help & legal</h2>
          <ul className="mt-3 space-y-1">
            <li>
              <a
                href={`mailto:${LEGAL.email.support}`}
                className="inline-flex min-h-10 items-center gap-2 text-sm text-dim transition-colors hover:text-mist"
              >
                <Mail size={15} aria-hidden="true" />
                Contact support
              </a>
            </li>
            {LEGAL_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-10 items-center text-sm text-dim transition-colors hover:text-mist"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="mt-8 flex flex-col gap-2 border-t border-white/[.08] pt-4 text-xs text-dim sm:flex-row sm:items-center sm:justify-between">
        <span>
          © {new Date().getFullYear()} {LEGAL.service}. All rights reserved.
        </span>
        <span>{LEGAL.site}</span>
      </div>
    </footer>
  );
}
