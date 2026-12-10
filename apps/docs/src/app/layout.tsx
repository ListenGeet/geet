import './global.css';
import type { ReactNode } from 'react';
import { RootProvider } from 'fumadocs-ui/provider/next';

const siteUrl = 'https://docs.listengeet.com';

export const metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: 'Geet',
  title: {
    default: 'Geet Docs - Listen together',
    template: '%s | Geet Docs',
  },
  description:
    'Learn how to listen, build playlists, connect with friends, support independent artists, and contribute to Geet.',
  icons: {
    icon: [
      { url: 'https://cdn.listengeet.com/docs/icon.svg', type: 'image/svg+xml' },
      { url: 'https://cdn.listengeet.com/docs/favicon.ico', sizes: 'any' },
    ],
    apple: 'https://cdn.listengeet.com/docs/apple-icon.png',
  },
  keywords: [
    'Geet',
    'Geet music',
    'music streaming',
    'Punjabi music',
    'Hindi music',
    'open-source music',
    'Geet help',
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
    siteName: 'Geet Docs',
    title: 'Geet Docs - Listen together',
    description:
      'Guides for listeners, independent artists, and contributors to Geet, the free and open-source music app.',
    url: siteUrl,
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Geet Docs' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Geet Docs - Listen together',
    description: 'Guides for listeners, independent artists, and contributors to Geet.',
    images: ['/opengraph-image'],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'Geet',
      url: 'https://listengeet.com',
      sameAs: ['https://github.com/listengeet/geet'],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Geet Docs',
      url: siteUrl,
      description:
        'Documentation for listening, artists, and contributors to the free and open-source Geet music app.',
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
