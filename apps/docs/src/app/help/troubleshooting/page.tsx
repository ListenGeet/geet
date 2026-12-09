import Link from 'next/link';
import { GuideIcon } from '@/components/GuideIcon';
import { SiteFooter, SiteHeader } from '@/components/SiteHeader';

export const metadata = {
  title: 'Troubleshooting',
  description: 'Steps to try when Geet playback, sign-in, or playlist links are not working.',
};

const issues = [
  {
    title: 'Playback does not start',
    steps: [
      'Check your internet connection and device volume.',
      'Reload the page and try playback again.',
      'Guest playback is limited to previews where available.',
    ],
    icon: 'headphones' as const,
  },
  {
    title: 'A playlist link cannot be found',
    steps: [
      'Private playlists are visible only to their owner.',
      'Ask the owner to use Unlisted or Public visibility.',
      'The playlist may also have been deleted.',
    ],
    icon: 'share' as const,
  },
  {
    title: 'Sign-in is not working',
    steps: [
      'Reload the page and try again.',
      'If the problem continues, contact Geet support.',
      'Never send anyone your password or sign-in code.',
    ],
    icon: 'shield' as const,
  },
];

export default function TroubleshootingPage() {
  return (
    <div className="marketing-page">
      <SiteHeader />
      <main className="article-page section-wrap">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link href="/help">Help centre</Link>
          <span>/</span>
          <span>Troubleshooting</span>
        </nav>
        <header className="article-header">
          <p className="eyebrow">
            <span className="eyebrow-dot" /> BACK TO THE MUSIC
          </p>
          <h1>
            Let’s get things
            <br />
            <span>working again.</span>
          </h1>
          <p>Try the steps below for a few common hiccups.</p>
        </header>
        <section className="trouble-list" aria-label="Common issues">
          {issues.map((issue) => (
            <article className="trouble-card" key={issue.title}>
              <span className="guide-icon">
                <GuideIcon name={issue.icon} />
              </span>
              <div>
                <h2>{issue.title}</h2>
                <ol>
                  {issue.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
            </article>
          ))}
        </section>
        <div className="article-next">
          <span className="guide-icon">
            <GuideIcon name="book" />
          </span>
          <div>
            <b>Want to learn more?</b>
            <p>
              Browse the <Link href="/docs/player">player guide</Link>,{' '}
              <Link href="/docs/playlists">playlist guide</Link>, or{' '}
              <Link href="/help/faq">frequently asked questions</Link>.
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
