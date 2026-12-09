import Link from 'next/link';
import { GuideIcon } from '@/components/GuideIcon';
import { SiteFooter, SiteHeader } from '@/components/SiteHeader';

export const metadata = {
  title: 'Frequently asked questions',
  description: 'Quick answers about listening, playlists, and sharing music on Geet.',
};

const questions = [
  {
    q: 'Can I listen without an account?',
    a: 'You can browse public songs as a guest. Guest playback uses a preview when one is available.',
  },
  {
    q: 'Are my playlists public?',
    a: 'No. New playlists are private. The owner can choose Unlisted or Public in playlist settings.',
  },
  {
    q: 'What is the difference between Private, Unlisted, and Public?',
    a: 'Private playlists are visible only to their owner. Unlisted playlists can be opened by people with the link. Public playlists can be discovered by anyone.',
  },
  {
    q: 'Why is a song missing from a playlist?',
    a: 'Songs that are no longer available are filtered from shared playlist pages.',
  },
  {
    q: 'Can I share a private playlist?',
    a: 'Change its visibility to Unlisted or Public in playlist settings. Unlisted is for sharing with a link; Public makes the playlist discoverable.',
  },
];

export default function FAQPage() {
  return (
    <div className="marketing-page">
      <SiteHeader />
      <main className="article-page section-wrap">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link href="/help">Help centre</Link>
          <span>/</span>
          <span>FAQs</span>
        </nav>
        <header className="article-header">
          <p className="eyebrow">
            <span className="eyebrow-dot" /> QUICK ANSWERS
          </p>
          <h1>
            Frequently asked
            <br />
            <span>questions.</span>
          </h1>
          <p>The little things you might be wondering about Geet.</p>
        </header>
        <section className="faq-list" aria-label="Frequently asked questions">
          {questions.map(({ q, a }, index) => (
            <details className="faq-item" key={q} open={index === 0}>
              <summary>
                <span>{q}</span>
                <span className="faq-toggle" aria-hidden="true" />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
        <div className="article-next">
          <span className="guide-icon">
            <GuideIcon name="headphones" />
          </span>
          <div>
            <b>Need help with something specific?</b>
            <p>
              See the <Link href="/help/troubleshooting">troubleshooting guide</Link> or browse all{' '}
              <Link href="/docs/getting-started">Geet guides</Link>.
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
