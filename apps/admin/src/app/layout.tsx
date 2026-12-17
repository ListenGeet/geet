import { ClerkProvider } from '@clerk/nextjs';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { MeProvider } from '@/components/MeProvider';
import { cdnAsset } from '@/lib/cdn';
import { inter, notoDevanagari, notoGurmukhi, outfit } from './fonts';
import '../../../../packages/config/design-tokens.css';
import '../styles/base.css';
import '../styles/admin.css';

export const metadata: Metadata = {
  title: 'ListenGeet Admin',
  robots: { index: false, follow: false, noarchive: true, nosnippet: true },
  icons: { icon: cdnAsset('/favicon.svg') },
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
        <ClerkProvider
          telemetry={{ disabled: true }}
          signInUrl="/sign-in"
          signInFallbackRedirectUrl="/"
        >
          <MeProvider>{children}</MeProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
