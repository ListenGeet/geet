export const metadata = {
  title: 'Troubleshooting',
  description: 'Fix common Geet playback, playlist link, and sign-in problems with these steps.',
  alternates: { canonical: '/help/troubleshooting' },
  openGraph: {
    type: 'article',
    title: 'Geet troubleshooting',
    description: 'Fix common Geet playback, playlist link, and sign-in problems with these steps.',
    url: 'https://docs.listengeet.com/help/troubleshooting',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Geet Docs' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Geet troubleshooting',
    description: 'Fix common Geet playback, playlist link, and sign-in problems with these steps.',
    images: ['/opengraph-image'],
  },
};
export default function TroubleshootingPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <h1 className="text-4xl font-bold">Troubleshooting</h1>
      <h2 className="mt-8 text-2xl font-semibold">Playback does not start</h2>
      <p>
        Check your connection and device volume, then reload the page. Guest playback is limited to
        previews where available.
      </p>
      <h2 className="mt-8 text-2xl font-semibold">A playlist link cannot be found</h2>
      <p>
        Private playlists are visible only to their owner. Ask the owner to use Unlisted or Public
        visibility. A playlist may also have been deleted.
      </p>
      <h2 className="mt-8 text-2xl font-semibold">Sign-in is not working</h2>
      <p>
        Reload the page and try again. If the problem continues, contact Geet support. Never send
        your password or sign-in code.
      </p>
    </main>
  );
}
