import type { Metadata, Viewport } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import { dark } from '@clerk/themes';
import { Inter } from 'next/font/google';
import './globals.css';
import Providers from '@/components/Providers';
import Shell from '@/components/Shell';

const body = Inter({ subsets: ['latin'], variable: '--font-body' });
const SUPABASE_ORIGIN = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : '';
  } catch {
    return '';
  }
})();

export const metadata: Metadata = {
  title: { default: 'Geet', template: '%s · Geet' },
  description: 'Free music with friends. Listen together, chat, and build playlists.',
  manifest: '/manifest.webmanifest',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  appleWebApp: { capable: true, title: 'Geet', statusBarStyle: 'black-translucent' },
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/icons/favicon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/favicon-48.png', sizes: '48x48', type: 'image/png' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/icons/apple-touch-icon.png',
  },
  openGraph: {
    type: 'website',
    url: '/',
    title: 'Geet',
    description: 'Free music with friends. Listen together, chat, and build playlists.',
    images: [{ url: '/og/geet-default.jpg', width: 1200, height: 630, alt: 'Geet music app' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Geet',
    description: 'Free music with friends. Listen together, chat, and build playlists.',
    images: ['/og/geet-default.jpg'],
  },
};
export const viewport: Viewport = {
  themeColor: '#0C0910',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider
      appearance={{
        baseTheme: dark,
        variables: {
          colorPrimary: '#E8B04A',
          colorTextOnPrimaryBackground: '#0C0910',
          colorBackground: '#15101C',
          colorInputBackground: '#1F1829',
          colorText: '#F2EDE6',
          colorTextSecondary: '#9D93A8',
          borderRadius: '0.75rem',
          fontFamily: 'var(--font-body), system-ui, sans-serif',
        },
      }}
    >
      <html lang="en" className={`${body.variable}`}>
        <head>
          {SUPABASE_ORIGIN && (
            <>
              {/* One connection pool for cover images (no CORS) and one for REST calls (CORS), opened before the JS asks for them. */}
              <link rel="preconnect" href={SUPABASE_ORIGIN} />
              <link rel="preconnect" href={SUPABASE_ORIGIN} crossOrigin="anonymous" />
            </>
          )}
        </head>
        <body>
          <Providers>
            <Shell>{children}</Shell>
          </Providers>
        </body>
      </html>
    </ClerkProvider>
  );
}
