import { ClerkProvider } from '@clerk/nextjs';
import { GoogleAnalytics } from '@next/third-parties/google';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Analytics } from '@vercel/analytics/next';
import { MeProvider } from '@/components/auth/MeProvider';
import { OnboardingGuard } from '@/components/auth/OnboardingGuard';
import { RegisterServiceWorker } from '@/components/RegisterServiceWorker';
import { AppShell } from '@/components/shell/AppShell';
import { PlayerProvider } from '@/components/player/PlayerProvider';
import { LocaleProvider } from '@/lib/locale';
import { cdnAsset } from '@/lib/cdn';
import { isNonProductionSite } from '@/lib/site';
import { inter, notoDevanagari, notoGurmukhi, outfit } from './fonts';
import '../styles/tokens.css';
import '../styles/globals.css';
import '../styles/auth-pages.css';

const appUrl = process.env.NEXT_PUBLIC_APP_URL;
const dev = isNonProductionSite(appUrl);

export const metadata: Metadata = {
  metadataBase: new URL('https://listengeet.com'),
  title: {
    default: 'Free Music With Friends, Songs & Playlists | ListenGeet',
    template: '%s | ListenGeet',
  },
  description:
    'Discover free music, share songs, and listen together with friends on ListenGeet. Explore a growing catalogue of independent artists and playlists.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: cdnAsset('/favicon.svg'), type: 'image/svg+xml' },
      { url: cdnAsset('/favicon.ico'), sizes: 'any' },
      { url: cdnAsset('/icons/favicon-32.png'), sizes: '32x32', type: 'image/png' },
    ],
    apple: cdnAsset('/icons/apple-touch-icon.png'),
  },
  openGraph: {
    title: 'Free Music With Friends on ListenGeet',
    description:
      'Discover free music, share songs, and listen together with friends on ListenGeet. Explore a growing catalogue of independent artists and playlists.',
    url: 'https://listengeet.com',
    siteName: 'ListenGeet',
    locale: 'en_US',
    type: 'website',
    images: [{ url: cdnAsset('/og/geet-default-v2.jpg'), width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Music With Friends on ListenGeet',
    description:
      'Discover free music, share songs, and listen together with friends on ListenGeet. Explore a growing catalogue of independent artists and playlists.',
    images: [cdnAsset('/og/geet-default-v2.jpg')],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#000000',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const fonts = [outfit, inter, notoGurmukhi, notoDevanagari].map((f) => f.variable).join(' ');
  return (
    <html lang="en" className={fonts}>
      <body>
        {dev ? <div className="env-bar" role="presentation" data-testid="dev-bar" /> : null}
        <ClerkProvider
          telemetry={{ disabled: true }}
          signInUrl="/login"
          signUpUrl="/signup"
          signInFallbackRedirectUrl="/"
          signUpForceRedirectUrl="/onboarding"
        >
          <MeProvider>
            <LocaleProvider>
              <PlayerProvider>
                <OnboardingGuard />
                <AppShell>{children}</AppShell>
              </PlayerProvider>
            </LocaleProvider>
          </MeProvider>
        </ClerkProvider>
        <RegisterServiceWorker />
        <Analytics />
        {process.env.NEXT_PUBLIC_GA_ID ? (
          <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />
        ) : null}
      </body>
    </html>
  );
}
