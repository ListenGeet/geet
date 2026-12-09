import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-16">
      <p>GEET · HELP CENTRE</p>
      <h1 className="text-5xl font-bold">Music, together.</h1>
      <p className="mt-4 text-lg">Guides for listening, playlists, and using Geet.</p>
      <div className="mt-8 flex gap-4">
        <Link href="/docs/getting-started">Get started</Link>
        <Link href="/help">Get help</Link>
        <Link href="/docs/api-reference">API reference</Link>
      </div>
    </main>
  );
}
