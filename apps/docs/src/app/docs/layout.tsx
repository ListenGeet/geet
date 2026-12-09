import type { ReactNode } from 'react';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { source } from '@/lib/source';
import { BrandMark } from '@/components/BrandMark';

function DocsBrand() {
  return <BrandMark compact />;
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <DocsLayout
      tree={source.pageTree}
      nav={{ title: <DocsBrand />, url: '/' }}
      links={[
        { type: 'main', url: '/help', text: 'Help', on: 'nav' },
        {
          type: 'button',
          url: 'https://listengeet.com',
          text: 'Open Geet',
          external: true,
          on: 'nav',
        },
      ]}
    >
      {children}
    </DocsLayout>
  );
}
