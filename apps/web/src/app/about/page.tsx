import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About Geet',
  description:
    'Geet is a free music app for discovering songs, making playlists, and listening together with friends.',
  alternates: { canonical: '/about', languages: { en: '/about', 'x-default': '/about' } },
};

export default function AboutPage() {
  return (
    <main className="legal-page">
      <h1>About Geet</h1>
      <p>
        Geet is a free music app for discovering songs, making playlists, and listening together
        with friends. Browse Punjabi, Hindi, and English music on the web or{' '}
        <Link href="/download">Android</Link>.
      </p>
      <p>
        You can browse without an account. A free account adds full-song listening and social
        features.
      </p>
      <p>
        Learn how Geet works in the <a href="https://docs.listengeet.com">Docs</a>, or explore the
        project on <a href="https://github.com/ListenGeet/geet">GitHub</a>.
      </p>
    </main>
  );
}
