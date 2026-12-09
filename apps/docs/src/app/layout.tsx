import 'fumadocs-ui/css/neutral.css';
import 'fumadocs-ui/css/preset.css';
import type { ReactNode } from 'react';
import { RootProvider } from 'fumadocs-ui/provider/next';

export const metadata = {
  title: { default: 'Geet Help & Docs', template: '%s | Geet' },
  description: 'Guides and help for Geet.',
};
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <RootProvider>{children}</RootProvider>
      </body>
    </html>
  );
}
