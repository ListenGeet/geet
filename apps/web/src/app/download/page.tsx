import type { Metadata } from 'next';

const apkUrl = 'https://github.com/listengeet/geet/releases/download/android-latest/geet.apk';

export const metadata: Metadata = {
  title: 'Get Geet for Android',
  description:
    'Download and install the Geet Android app to discover music, build playlists, and listen together.',
  alternates: { canonical: '/download', languages: { en: '/download', 'x-default': '/download' } },
  openGraph: {
    title: 'Get Geet for Android',
    description:
      'Download and install the Geet Android app to discover music, build playlists, and listen together.',
    url: '/download',
    siteName: 'Geet',
    type: 'website',
  },
};

export default function DownloadPage() {
  return (
    <main className="legal-page">
      <h1>Get Geet for Android</h1>
      <p>Geet for Android is available for Android devices.</p>
      <p>
        <a className="btn btn-primary" href={apkUrl}>
          Download
        </a>
      </p>
      <h2>Install the app</h2>
      <ol>
        <li>Allow installs from your browser when Android asks.</li>
        <li>Open the downloaded file and tap Install.</li>
        <li>If Play Protect appears, choose Install anyway to continue.</li>
      </ol>
      <p>App updates install automatically. This download is for Android only.</p>
    </main>
  );
}
