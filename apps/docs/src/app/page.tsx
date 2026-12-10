import Link from 'next/link';
import type { ReactNode } from 'react';
import CopyCommandButton from './copy-command-button';

export const metadata = {
  title: { absolute: 'Geet Music Guides for Listeners, Artists & Contributors' },
  description:
    'Explore Geet music guides for listening, playlists, friends, independent artists, music rights, and open-source contributions.',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    title: 'Geet Music Guides for Listeners, Artists & Contributors',
    description:
      'Explore Geet music guides for listening, playlists, friends, independent artists, music rights, and open-source contributions.',
    url: 'https://docs.listengeet.com',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Geet Docs' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Geet Music Guides for Listeners, Artists & Contributors',
    description:
      'Explore Geet music guides for listening, playlists, friends, independent artists, music rights, and open-source contributions.',
    images: ['/opengraph-image'],
  },
};

const guides = [
  {
    title: 'Listening & Library',
    description: 'Find music, tune your library, and make playlists that feel like yours.',
    href: '/docs/getting-started',
    icon: 'music',
  },
  {
    title: 'Friends & Ask',
    description: 'Share what you hear, connect with friends, and listen in sync.',
    href: '/docs/social',
    icon: 'friends',
  },
  {
    title: 'Artists & Rights',
    description: 'Learn about uploads, artist credits, and music rights on Geet.',
    href: '/docs/product-guides',
    icon: 'artist',
  },
  {
    title: 'Open Source & Legal',
    description: "Set up the project, contribute, and understand Geet's policies.",
    href: '/docs/contributing',
    icon: 'code',
  },
];

export default function HomePage() {
  return (
    <main className="geet-home">
      <section className="geet-home-hero" aria-labelledby="home-title">
        <p className="geet-eyebrow">
          Geet <span aria-hidden="true">&middot;</span> Music, together
        </p>
        <h1 id="home-title">Geet music guides for listeners, artists, and contributors.</h1>
        <p className="geet-home-lede">
          Find clear guides to listen, share music with friends, build your library, and contribute
          to a free, ad-free music community.
        </p>
        <div className="geet-home-actions">
          <Link className="geet-button geet-button-primary" href="/docs/getting-started">
            Get started <span aria-hidden="true">&rarr;</span>
          </Link>
          <a className="geet-button" href="https://github.com/listengeet/geet">
            Explore on GitHub <span aria-hidden="true">&nearr;</span>
          </a>
        </div>
        <div className="geet-command" aria-label="Install the Geet project">
          <code>git clone https://github.com/listengeet/geet.git</code>
          <CopyCommandButton />
        </div>
      </section>

      <section aria-labelledby="guides-title">
        <div className="geet-section-heading">
          <h2 id="guides-title">Find your way around</h2>
          <p>Pick a starting point. The rest is easy to find.</p>
        </div>
        <div className="geet-guide-grid">
          {guides.map((guide) => (
            <Link className="geet-guide-card" href={guide.href} key={guide.title}>
              <span className="geet-card-mark" aria-hidden="true">
                <GuideIcon name={guide.icon} />
              </span>
              <span className="geet-card-arrow" aria-hidden="true">
                &rarr;
              </span>
              <h3>{guide.title}</h3>
              <p>{guide.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="geet-home-about" aria-labelledby="about-title">
        <h2 id="about-title">Explore Geet music guides</h2>
        <p>
          Geet is free, ad-free music streaming across Punjabi, Hindi, and English. These Geet music
          guides help listeners find tracks, manage a library, and create playlists. New to Geet?{' '}
          <Link href="/docs/getting-started">Start with the listening guide</Link>, then learn how
          to organize your collection with <Link href="/docs/playlists">playlists</Link>.
        </p>
        <p>
          Music is better together. Learn how to connect with friends in the{' '}
          <Link href="/docs/social">friends guide</Link>, join{' '}
          <Link href="/docs/listening-sessions">synchronized listening sessions</Link>, and manage
          your <Link href="/docs/account-privacy">account and privacy settings</Link>.
        </p>
        <p>
          You can browse public songs without an account. Guest playback uses previews when
          available, while signed-in listeners can keep favorites, playlists, and listening history.
          The <Link href="/docs/player">player guide</Link> covers playback controls, and
          <Link href="/help/troubleshooting"> troubleshooting</Link> helps with playback, sign-in,
          and playlist-link problems.
        </p>
        <p>
          Geet is open source and welcomes independent artists and contributors. Read about{' '}
          <Link href="/docs/product-guides">artist uploads, credits, and music rights</Link>, then
          follow the <Link href="/docs/contributing">contribution guide</Link> or{' '}
          <Link href="/docs/developer-setup">set up the project locally</Link>. For quick answers,
          browse the <Link href="/help/faq">Geet FAQ</Link>.
        </p>
      </section>

      <footer className="geet-home-footer">
        <span>Built in the open, for everyone who loves music.</span>
        <span>
          <a href="https://listengeet.com">Listen to Geet</a>
          {' · '}
          <a href="https://github.com/listengeet/geet">Source code</a>
        </span>
      </footer>
    </main>
  );
}

function GuideIcon({ name }: { name: string }) {
  const paths: Record<string, ReactNode> = {
    music: (
      <>
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
      </>
    ),
    friends: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20v-1a6 6 0 0 1 12 0v1" />
        <path d="M16 5.5a3 3 0 0 1 0 5.8M18 14a5 5 0 0 1 3 4.6V20" />
      </>
    ),
    artist: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    code: <path d="m8 7-5 5 5 5m8-10 5 5-5 5m-2-12-4 14" />,
  };

  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="18"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
      width="18"
    >
      {paths[name]}
    </svg>
  );
}
