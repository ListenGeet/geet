import './global.css';
import type { ReactNode } from 'react';
import { RootProvider } from 'fumadocs-ui/provider/next';

const siteUrl = 'https://docs.listengeet.com';

export const metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: 'ListenGeet',
  title: {
    default: 'ListenGeet Docs - Listen together',
    template: '%s | ListenGeet Docs',
  },
  description:
    'Learn how to listen, build playlists, connect with friends, support independent artists, and contribute to ListenGeet.',
  icons: {
    icon: [
      { url: 'https://cdn.listengeet.com/docs/icon.svg', type: 'image/svg+xml' },
      { url: 'https://cdn.listengeet.com/docs/favicon.ico', sizes: 'any' },
    ],
    apple: 'https://cdn.listengeet.com/docs/apple-icon.png',
  },
  keywords: [
    'ListenGeet',
    'ListenGeet music',
    'music streaming',
    'Punjabi music',
    'Hindi music',
    'open-source music',
    'ListenGeet help',
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      maxImagePreview: 'large',
      maxSnippet: -1,
      maxVideoPreview: -1,
    },
  },
  openGraph: {
    type: 'website',
    siteName: 'ListenGeet Docs',
    title: 'ListenGeet Docs - Listen together',
    description:
      'Guides for listeners, independent artists, and contributors to ListenGeet, the free and open-source music app.',
    url: siteUrl,
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'ListenGeet Docs' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ListenGeet Docs - Listen together',
    description: 'Guides for listeners, independent artists, and contributors to ListenGeet.',
    images: ['/opengraph-image'],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'ListenGeet',
      alternateName: 'Geet',
      url: 'https://listengeet.com',
      sameAs: ['https://github.com/listengeet/geet'],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'ListenGeet Docs',
      url: siteUrl,
      description:
        'Documentation for listening, artists, and contributors to the free and open-source ListenGeet music app.',
      inLanguage: 'en',
    },
  ];

  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
          }}
        />
        <RootProvider theme={{ defaultTheme: 'dark', enableSystem: false }}>
          {children}
        </RootProvider>
      </body>
    </html>
  );
}
