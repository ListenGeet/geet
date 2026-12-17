import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { cdnAsset } from '@/lib/cdn';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://status.listengeet.com'),
  title: { default: 'ListenGeet status', template: '%s | ListenGeet status' },
  description:
    'Live status and 90-day uptime for ListenGeet: website, API, media and documentation.',
  icons: {
    icon: [
      { url: cdnAsset('/favicon.svg'), type: 'image/svg+xml' },
      { url: cdnAsset('/favicon.ico'), sizes: 'any' },
      { url: cdnAsset('/icons/favicon-32.png'), sizes: '32x32', type: 'image/png' },
    ],
    apple: cdnAsset('/icons/apple-touch-icon.png'),
  },
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: '#000000', colorScheme: 'dark' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
