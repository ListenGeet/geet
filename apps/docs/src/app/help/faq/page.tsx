export const metadata = {
  title: 'Frequently asked questions',
  description: 'Answers about guest listening, private playlists, and finding music on Geet.',
  alternates: { canonical: '/help/faq' },
  openGraph: {
    type: 'article',
    title: 'Geet frequently asked questions',
    description: 'Answers about guest listening, private playlists, and finding music on Geet.',
    url: 'https://docs.listengeet.com/help/faq',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Geet Docs' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Geet frequently asked questions',
    description: 'Answers about guest listening, private playlists, and finding music on Geet.',
    images: ['/opengraph-image'],
  },
};
export default function FAQPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <h1 className="text-4xl font-bold">Frequently asked questions</h1>
      <h2 className="mt-8 text-2xl font-semibold">Can I listen without an account?</h2>
      <p>
        You can browse public songs as a guest. Guest playback uses a preview when one is available.
      </p>
      <h2 className="mt-8 text-2xl font-semibold">Are my playlists public?</h2>
      <p>
        No. New playlists are private. The owner can choose Unlisted or Public in playlist settings.
      </p>
      <h2 className="mt-8 text-2xl font-semibold">Why is a song missing from a playlist?</h2>
      <p>Songs that are no longer available are filtered from shared playlist pages.</p>
    </main>
  );
}
