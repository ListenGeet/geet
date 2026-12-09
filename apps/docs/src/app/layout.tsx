import 'fumadocs-ui/css/neutral.css';
import 'fumadocs-ui/css/preset.css';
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
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: 'Geet Docs',
    title: 'Geet Docs - Listen together',
    description:
      'Guides for listeners, independent artists, and contributors to Geet, the free and open-source music app.',
    url: siteUrl,
  },
  twitter: {
    card: 'summary',
    title: 'Geet Docs - Listen together',
    description:
      'Guides for listeners, independent artists, and contributors to Geet.',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <RootProvider theme={{ defaultTheme: 'dark', enableSystem: false }}>
          {children}
        </RootProvider>
      </body>
    </html>
  );
}
