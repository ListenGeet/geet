import Link from 'next/link';

export const metadata = {
  title: 'Help and troubleshooting',
  description: 'Answers to common Geet account, playlist, playback, and connection questions.',
  alternates: { canonical: '/help' },
  openGraph: {
    type: 'website',
    title: 'Geet Help and troubleshooting',
    description: 'Answers to common Geet account, playlist, playback, and connection questions.',
    url: 'https://docs.listengeet.com/help',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Geet Docs' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Geet Help and troubleshooting',
    description: 'Answers to common Geet account, playlist, playback, and connection questions.',
    images: ['/opengraph-image'],
  },
};
const topics = [
  [
    'Getting started',
    'Create an account, choose music languages, and find your first songs.',
    '/docs/getting-started',
  ],
  [
    'Player',
    'Playback needs an available connection. Guest listening uses previews where provided.',
    '/docs/player',
  ],
  [
    'Playlists',
    'Playlists are private by default. Owners can make them unlisted or public.',
    '/docs/playlists',
  ],
  [
    'Account and privacy',
    'Review profile visibility, account settings, and data controls.',
    '/docs/account-privacy',
  ],
  [
    'Frequently asked questions',
    'Answers about guest listening, playlists, and missing songs.',
    '/help/faq',
  ],
  [
    'Troubleshooting',
    'Steps for playback, sign-in, and playlist link issues.',
    '/help/troubleshooting',
  ],
];
export default function HelpPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <h1 className="text-4xl font-bold">Help</h1>
      <p>Common questions and troubleshooting for Geet.</p>
      <ul className="mt-8 space-y-6">
        {topics.map(([title, answer, href]) => (
          <li key={title}>
            <h2 className="text-xl font-semibold">{title}</h2>
            <p>{answer}</p>
            <Link href={href!}>Read more</Link>
          </li>
        ))}
      </ul>
      <p className="mt-8">
        <Link href="/docs">Browse all documentation</Link>
      </p>
    </main>
  );
}
