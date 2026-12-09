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
import { isNonProductionSite } from '@/lib/site';
import { inter, notoDevanagari, notoGurmukhi, outfit } from './fonts';
import '../styles/globals.css';
import '../styles/admin.css';
import '../styles/theme.css';

const appUrl = process.env.NEXT_PUBLIC_APP_URL;
const dev = isNonProductionSite(appUrl);

export const metadata: Metadata = {
  metadataBase: new URL('https://listengeet.com'),
  title: { default: 'ListenGeet: Free, ad-free music', template: '%s | ListenGeet' },
  description: 'Listen to music with friends, jam together, share songs, and build your library.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/icons/apple-touch-icon.png',
  },
  openGraph: {
    title: 'ListenGeet: Free, ad-free music',
    description: 'Listen to music with friends, jam together, share songs, and build your library.',
    url: 'https://listengeet.com',
    siteName: 'ListenGeet',
    images: [{ url: '/og/geet-default.jpg', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ListenGeet: Free, ad-free music',
    description: 'Listen to music with friends, jam together, share songs, and build your library.',
    images: ['/og/geet-default.jpg'],
  },
  robots:
    dev || process.env.VERCEL_ENV !== 'production'
      ? { index: false, follow: false }
      : { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#0d0911',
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
          signInUrl="/sign-in"
          signUpUrl="/sign-up"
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
        <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID || ''} />
      </body>
    </html>
  );
}
