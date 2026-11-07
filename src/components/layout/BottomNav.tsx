'use client';

import { useTranslations } from 'next-intl';
import type { NavDef } from '@/lib/nav';
import NavItem from './NavItem';

export default function BottomNav({
  items,
  path,
  signedIn,
  friendsBadge,
  isActive,
}: {
  items: NavDef[];
  path: string;
  signedIn: boolean;
  friendsBadge: number;
  isActive: (path: string, href: string) => boolean;
}) {
  const t = useTranslations();
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 grid h-[calc(64px+var(--safe-b))] grid-cols-5 items-center bg-gradient-to-t from-black via-black/95 to-black/80 pb-[var(--safe-b)] md:hidden"
      aria-label={t('nav.primary')}
    >
      {items.map((item) => (
        <NavItem
          key={item.href}
          item={item}
          active={isActive(path, item.href)}
          signedIn={signedIn}
          badge={item.key === 'friends' ? friendsBadge : 0}
          mobile
        />
      ))}
    </nav>
  );
}
