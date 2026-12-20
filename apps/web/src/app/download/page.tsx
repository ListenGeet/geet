import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Get ListenGeet for Android',
  description:
    'Download and install the ListenGeet Android app to discover music, build playlists, and listen together.',
  alternates: { canonical: '/download', languages: { en: '/download', 'x-default': '/download' } },
  openGraph: {
    title: 'Get ListenGeet for Android',
    description:
      'Download and install the ListenGeet Android app to discover music, build playlists, and listen together.',
    url: '/download',
    siteName: 'ListenGeet',
    type: 'website',
  },
};

type ReleaseDetails = {
  version: string | null;
  size: string | null;
  date: string | null;
  sha256: string | null;
};

async function getReleaseDetails(): Promise<ReleaseDetails> {
  try {
    const releaseResponse = await fetch(
      'https://api.github.com/repos/listengeet/geet/releases/tags/android-stable',
      {
        headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'Geet-Web' },
        next: { revalidate: 3600 },
      },
    );
    if (!releaseResponse.ok) throw new Error('Release unavailable');
    const release = await releaseResponse.json();
    const asset = release.assets?.find((item: { name?: string }) => item.name === 'geet.apk');
    const checksumAsset = release.assets?.find(
      (item: { name?: string }) => item.name === 'geet.apk.sha256',
    );
    const version =
      typeof release.body === 'string'
        ? (release.body.match(/^Version:\s*(\S+)/im)?.[1] ?? null)
        : null;
    let sha256: string | null = null;
    try {
      const checksumUrl =
        typeof checksumAsset?.browser_download_url === 'string'
          ? checksumAsset.browser_download_url
          : null;
      if (!checksumUrl) throw new Error('Checksum unavailable');
      const checksum = await fetch(checksumUrl, {
        headers: { 'User-Agent': 'Geet-Web' },
        next: { revalidate: 3600 },
      });
      if (checksum.ok) sha256 = (await checksum.text()).trim().split(/\s+/)[0] ?? null;
    } catch {
      sha256 = null;
    }
    return {
      version,
      size: typeof asset?.size === 'number' ? `${(asset.size / 1024 / 1024).toFixed(1)} MB` : null,
      date:
        typeof release.published_at === 'string'
          ? new Date(release.published_at).toLocaleDateString('en-IN')
          : null,
      sha256,
    };
  } catch {
    return { version: null, size: null, date: null, sha256: null };
  }
}

export default async function DownloadPage() {
  const release = await getReleaseDetails();
  return (
    <main className="legal-page">
      <h1>Get ListenGeet for Android</h1>
      <p>ListenGeet for Android is available for Android devices.</p>
      <p>
        <a className="btn btn-primary" href="/geet.apk" style={{ color: '#000000' }}>
          Download
        </a>
      </p>
      {(release.version || release.size || release.date || release.sha256) && (
        <dl>
          {release.version && (
            <>
              <dt>Version</dt>
              <dd>{release.version}</dd>
            </>
          )}
          {release.size && (
            <>
              <dt>Size</dt>
              <dd>{release.size}</dd>
            </>
          )}
          {release.date && (
            <>
              <dt>Published</dt>
              <dd>{release.date}</dd>
            </>
          )}
          {release.sha256 && (
            <>
              <dt>SHA-256</dt>
              <dd>{release.sha256}</dd>
            </>
          )}
        </dl>
      )}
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
