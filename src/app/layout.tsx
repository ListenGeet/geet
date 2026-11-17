import type { Metadata, Viewport } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import { dark } from '@clerk/themes';
import { Inter, Noto_Sans_Devanagari, Noto_Sans_Gurmukhi } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { cookies } from 'next/headers';
import { SIDEBAR_COOKIE, SIDEBAR_WIDTH_COOKIE, sidebarCollapsedFrom, sidebarWidthFrom } from '@/lib/nav';
import './globals.css';
import Providers from '@/components/Providers';
import Shell from '@/components/Shell';

const body = Inter({ subsets: ['latin'], variable: '--font-body' });
// Punjabi and Hindi UI text. Inter has no Gurmukhi/Devanagari glyphs, so these sit behind it in the font stack and are
// picked per character. Google splits each family by unicode-range, so an English-only visit downloads neither file.
const gurmukhi = Noto_Sans_Gurmukhi({
  subsets: ['gurmukhi'],
  variable: '--font-gurmukhi',
  display: 'swap',
  preload: false,
});
const devanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari'],
  variable: '--font-devanagari',
  display: 'swap',
  preload: false,
});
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

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, messages, jar] = await Promise.all([getLocale(), getMessages(), cookies()]);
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
          fontFamily: 'var(--font-body), var(--font-gurmukhi), var(--font-devanagari), system-ui, sans-serif',
        },
      }}
    >
      <html lang={locale} className={`${body.variable} ${gurmukhi.variable} ${devanagari.variable}`}>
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
          <NextIntlClientProvider locale={locale} messages={messages}>
            <Providers>
              <Shell
                initialCollapsed={sidebarCollapsedFrom(jar.get(SIDEBAR_COOKIE)?.value)}
                initialSidebarWidth={sidebarWidthFrom(jar.get(SIDEBAR_WIDTH_COOKIE)?.value)}
              >
                {children}
              </Shell>
            </Providers>
          </NextIntlClientProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
