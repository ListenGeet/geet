import Link from 'next/link';
import { GuideIcon } from '@/components/GuideIcon';
import { SearchButton } from '@/components/SearchButton';
import { SiteFooter, SiteHeader } from '@/components/SiteHeader';

const guides = [
  {
    icon: 'spark',
    title: 'Getting started',
    description: 'Find your way around Geet and make your first listening session yours.',
    href: '/docs/getting-started',
    tag: 'Start here',
  },
  {
    icon: 'headphones',
    title: 'The player',
    description: 'Learn the controls and get the most from listening on Geet.',
    href: '/docs/player',
    tag: 'Listen',
  },
  {
    icon: 'music',
    title: 'Playlists',
    description: 'Collect the tracks you love and choose who can see each playlist.',
    href: '/docs/playlists',
    tag: 'Make a mix',
  },
  {
    icon: 'people',
    title: 'Social',
    description: 'Connect with people and share what you are listening to.',
    href: '/docs/social',
    tag: 'Together',
  },
  {
    icon: 'play',
    title: 'Listening sessions',
    description: 'Set up a shared session and listen along with friends.',
    href: '/docs/listening-sessions',
    tag: 'Listen along',
  },
  {
    icon: 'shield',
    title: 'Account & privacy',
    description: 'Understand account settings, visibility, and your privacy choices.',
    href: '/docs/account-privacy',
    tag: 'Your account',
  },
] as const;

export default function HomePage() {
  return (
    <div className="marketing-page">
      <SiteHeader />
      <main>
        <section className="hero section-wrap">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-dot" /> THE GEET LISTENING GUIDE
            </p>
            <h1>
              Good music.
              <br />
              <span>Better together.</span>
            </h1>
            <p className="hero-description">
              Everything you need to find your sound, build a playlist, and share the moment.
            </p>
            <div className="hero-actions">
              <Link className="button-primary button-large" href="/docs/getting-started">
                Explore the guides <GuideIcon name="arrow" />
              </Link>
              <SearchButton />
            </div>
            <p className="hero-note">
              <GuideIcon name="check" /> Straightforward answers, whenever you need them.
            </p>
          </div>
          <div className="record-art" aria-hidden="true">
            <div className="record-ring record-ring--one" />
            <div className="record-ring record-ring--two" />
            <div className="record-ring record-ring--three" />
            <div className="record-label">
              <span className="record-mark">g.</span>
              <span className="record-wave">
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
            </div>
            <div className="record-caption">
              SIDE A <span>·</span> YOUR NEXT FAVOURITE
            </div>
            <div className="sound-chip">
              <GuideIcon name="headphones" />
              <span>
                Press play
                <br />
                <b>Find your people</b>
              </span>
            </div>
          </div>
        </section>

        <section className="guide-section section-wrap" id="guides">
          <div className="section-heading">
            <div>
              <p className="eyebrow">A GOOD PLACE TO START</p>
              <h2>Make yourself at home.</h2>
              <p>Pick a guide and make Geet yours.</p>
            </div>
            <Link className="text-link" href="/docs/getting-started">
              All documentation <GuideIcon name="arrow" />
            </Link>
          </div>
          <div className="guide-grid">
            {guides.map((guide, index) => (
              <Link className="guide-card" href={guide.href} key={guide.title}>
                <div className="guide-card-top">
                  <span className="guide-icon">
                    <GuideIcon name={guide.icon} />
                  </span>
                  <span className="guide-number">0{index + 1}</span>
                </div>
                <span className="guide-tag">{guide.tag}</span>
                <h3>{guide.title}</h3>
                <p>{guide.description}</p>
                <span className="card-arrow">
                  <GuideIcon name="arrow" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="together-section section-wrap">
          <div className="together-copy">
            <p className="eyebrow">THE GEET WAY</p>
            <h2>
              Discover a song.
              <br />
              Pass it along.
            </h2>
            <p>
              Geet makes space for finding music and enjoying it with other people. Here’s the
              simple rhythm:
            </p>
          </div>
          <ol className="listening-flow">
            <li>
              <span className="flow-icon">
                <GuideIcon name="search" />
              </span>
              <span>
                <b>Find</b>
                <small>Explore music and discover something new.</small>
              </span>
              <span className="flow-step">01</span>
            </li>
            <li>
              <span className="flow-icon">
                <GuideIcon name="headphones" />
              </span>
              <span>
                <b>Listen</b>
                <small>Play a track or put a playlist together.</small>
              </span>
              <span className="flow-step">02</span>
            </li>
            <li>
              <span className="flow-icon">
                <GuideIcon name="share" />
              </span>
              <span>
                <b>Share</b>
                <small>Bring your people into the moment.</small>
              </span>
              <span className="flow-step">03</span>
            </li>
          </ol>
        </section>

        <section className="privacy-strip section-wrap">
          <span className="privacy-icon">
            <GuideIcon name="lock" />
          </span>
          <div>
            <h2>Your playlists, your call.</h2>
            <p>
              Playlists start private. You can choose Unlisted to share by link, or Public to let
              anyone find them.
            </p>
          </div>
          <Link className="text-link" href="/docs/account-privacy">
            Explore privacy <GuideIcon name="arrow" />
          </Link>
        </section>
        <section className="help-cta section-wrap">
          <div>
            <p className="eyebrow">NEED A HAND?</p>
            <h2>We’ve got you.</h2>
            <p>Browse quick answers or search the guides to find just the right thing.</p>
          </div>
          <div className="help-actions">
            <Link className="button-primary" href="/help">
              Visit the help centre <GuideIcon name="arrow" />
            </Link>
            <Link className="button-secondary" href="/help/faq">
              Read the FAQs
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
