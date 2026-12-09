import Link from 'next/link';
import { GuideIcon, type GuideIconName } from '@/components/GuideIcon';
import { SearchButton } from '@/components/SearchButton';
import { SiteFooter, SiteHeader } from '@/components/SiteHeader';

export const metadata = {
  title: 'Help and troubleshooting',
  description: 'Answers to common Geet account, playlist, playback, and connection questions.',
};

const topics: {
  icon: GuideIconName;
  title: string;
  description: string;
  href: string;
  label: string;
}[] = [
  {
    icon: 'spark',
    title: 'Getting started',
    description: 'Create an account, choose music languages, and find your first songs.',
    href: '/docs/getting-started',
    label: 'Read the guide',
  },
  {
    icon: 'headphones',
    title: 'Playback & player',
    description: 'Learn the player controls and what to check when playback stops.',
    href: '/docs/player',
    label: 'Player guide',
  },
  {
    icon: 'music',
    title: 'Playlists',
    description: 'Understand playlist visibility and sharing options.',
    href: '/docs/playlists',
    label: 'Playlist guide',
  },
  {
    icon: 'shield',
    title: 'Account & privacy',
    description: 'Review profile visibility, account settings, and privacy choices.',
    href: '/docs/account-privacy',
    label: 'Account guide',
  },
  {
    icon: 'help',
    title: 'Frequently asked questions',
    description: 'Quick answers about guest listening, playlists, and missing songs.',
    href: '/help/faq',
    label: 'View answers',
  },
  {
    icon: 'check',
    title: 'Troubleshooting',
    description: 'Simple steps for playback, sign-in, and playlist link issues.',
    href: '/help/troubleshooting',
    label: 'Fix an issue',
  },
];

export default function HelpPage() {
  return (
    <div className="marketing-page">
      <SiteHeader />
      <main className="help-page section-wrap">
        <div className="help-hero">
          <p className="eyebrow">
            <span className="eyebrow-dot" /> HERE WHEN YOU NEED US
          </p>
          <h1>
            A little help
            <br />
            <span>goes a long way.</span>
          </h1>
          <p>Find an answer, get back to the music.</p>
          <SearchButton />
        </div>
        <section className="help-topics">
          <div className="section-heading">
            <div>
              <p className="eyebrow">HELP CENTRE</p>
              <h2>What can we help with?</h2>
            </div>
            <Link className="text-link" href="/docs/getting-started">
              Browse all guides <GuideIcon name="arrow" />
            </Link>
          </div>
          <div className="help-grid">
            {topics.map((topic) => (
              <Link className="help-card" href={topic.href} key={topic.title}>
                <span className="guide-icon">
                  <GuideIcon name={topic.icon} />
                </span>
                <span className="help-card-copy">
                  <b>{topic.title}</b>
                  <small>{topic.description}</small>
                  <span className="text-link">
                    {topic.label} <GuideIcon name="arrow" />
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>
        <div className="support-note">
          <span className="support-note-icon">
            <GuideIcon name="people" />
          </span>
          <p>
            <b>Still stuck?</b>
            <br />
            Visit the <Link href="/help/troubleshooting">troubleshooting guide</Link> for a few
            things to try.
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
