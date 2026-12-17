import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://status.listengeet.com'),
  title: { default: 'Geet status', template: '%s | Geet status' },
  description: 'Live status and 90-day uptime for Geet: website, API, media and documentation.',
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
