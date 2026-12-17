import './global.css';
import type { ReactNode } from 'react';
import { RootProvider } from 'fumadocs-ui/provider/next';

const siteUrl = 'https://developers.listengeet.com';

export const metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: 'Geet',
  title: {
    default: 'Geet Developers',
    template: '%s | Geet Developers',
  },
  description:
    'Architecture, API reference, data model and contribution guides for building on and contributing to Geet.',
  icons: {
    icon: [
      { url: 'https://cdn.listengeet.com/docs/icon.svg', type: 'image/svg+xml' },
      { url: 'https://cdn.listengeet.com/docs/favicon.ico', sizes: 'any' },
    ],
    apple: 'https://cdn.listengeet.com/docs/apple-icon.png',
  },
  keywords: ['Geet', 'music streaming', 'Punjabi music', 'Hindi music', 'open-source music'],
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
    siteName: 'Geet Developers',
    title: 'Geet Developers',
    description:
      'Architecture, API and contribution guides for Geet, the free and open-source music app.',
    url: siteUrl,
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Geet Developers' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Geet Developers',
    description: 'Architecture, API and contribution guides for Geet.',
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
      name: 'Geet Developers',
      url: siteUrl,
      description: 'Developer documentation for the free and open-source Geet music app.',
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
