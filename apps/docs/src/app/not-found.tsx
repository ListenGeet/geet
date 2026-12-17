import Link from 'next/link';
import { FullSearchTrigger } from 'fumadocs-ui/layouts/shared/slots/search-trigger';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { DocsPage } from 'fumadocs-ui/layouts/docs/page';
import { source } from '@/lib/source';

export const metadata = {
  title: 'Page not found',
  description: 'This ListenGeet Docs page could not be found.',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <DocsLayout tree={source.pageTree}>
      <DocsPage toc={[]} breadcrumb={{ enabled: false }} footer={{ enabled: false }}>
        <section className="geet-not-found">
          <p className="geet-not-found-code">404 - LISTENGEET DOCS</p>
          <h1>This page isn't here.</h1>
          <p className="geet-not-found-description">
            The link may be old or the page may have moved. Start with a guide, browse common
            questions, or search the docs.
          </p>
          <nav aria-label="Helpful links" className="geet-not-found-actions">
            <Link className="geet-not-found-action geet-not-found-action-primary" href="/">
              Getting started
            </Link>
            <Link className="geet-not-found-action" href="/faq">
              FAQ
            </Link>
            <FullSearchTrigger className="geet-not-found-action" />
          </nav>
        </section>
      </DocsPage>
    </DocsLayout>
  );
}
