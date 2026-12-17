import type { ReactNode } from 'react';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { source } from '@/lib/source';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <DocsLayout
      tree={source.pageTree}
      nav={{
        title: (
          <span className="geet-brand-link">
            <img
              alt="ListenGeet"
              className="geet-wordmark geet-wordmark-dark"
              height={22}
              src="https://cdn.listengeet.com/brand/geet-wordmark-white-bars.png"
              width={67}
            />
            <img
              alt="ListenGeet"
              className="geet-wordmark geet-wordmark-light"
              height={22}
              src="https://cdn.listengeet.com/brand/geet-wordmark-black-bars.png"
              width={67}
            />
          </span>
        ),
      }}
    >
      {children}
    </DocsLayout>
  );
}
