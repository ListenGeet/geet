import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { source } from '@/lib/source';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <DocsLayout
      tree={source.pageTree}
      nav={{
        title: (
          <Link aria-label="Geet documentation home" className="geet-brand-link" href="/">
            <Image
              alt="Geet"
              className="geet-wordmark geet-wordmark-dark"
              height={22}
              priority
              src="/brand/geet-wordmark-white-bars.png"
              width={67}
            />
            <Image
              alt=""
              aria-hidden="true"
              className="geet-wordmark geet-wordmark-light"
              height={22}
              priority
              src="/brand/geet-wordmark-black-bars.png"
              width={67}
            />
          </Link>
        ),
        links: [
          { text: 'Listen', url: 'https://listengeet.com' },
          { text: 'Help', url: '/help' },
          { text: 'Contribute', url: '/docs/contributing' },
          { text: 'GitHub', url: 'https://github.com/listengeet/geet' },
        ],
      }}
    >
      {children}
    </DocsLayout>
  );
}
