import Link from 'next/link';
import { LEGAL, LEGAL_LINKS } from '@/lib/legal';

/** Shared frame for the legal pages: readable column, consistent typography, links between the three documents. */
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <article className="max-w-2xl pb-8 text-[15px] leading-7 text-dim [&_a]:text-accent [&_a]:underline [&_h1]:text-3xl [&_h1]:font-extrabold [&_h1]:text-mist [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-mist [&_li]:mt-1 [&_p]:mt-3 [&_strong]:text-mist [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
      {children}
      <nav
        aria-label="Legal documents"
        className="mt-10 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-5 text-sm"
      >
        {LEGAL_LINKS.map((l) => (
          <Link key={l.href} href={l.href}>
            {l.label}
          </Link>
        ))}
        <a href={`mailto:${LEGAL.email.support}`}>Contact</a>
      </nav>
    </article>
  );
}
