'use client';

import Link from 'next/link';
import { SignInButton, UserButton } from '@clerk/nextjs';
import { Menu, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { NavDef } from '@/lib/nav';
import NavItem from './NavItem';
import SidebarLibrary from './SidebarLibrary';
import Wordmark from './Wordmark';

export default function DesktopSidebar({
  collapsed,
  groups,
  path,
  online,
  signedIn,
  displayName,
  friendsBadge,
  settingsItem,
  isActive,
  onToggle,
}: {
  collapsed: boolean;
  groups: NavDef[][];
  path: string;
  online: boolean;
  signedIn: boolean;
  displayName?: string | null;
  friendsBadge: number;
  settingsItem: NavDef;
  isActive: (path: string, href: string) => boolean;
  onToggle: () => void;
}) {
  const t = useTranslations();
  return (
    <aside
      id="geet-sidebar"
      className={`fixed inset-y-0 left-0 z-50 hidden flex-col bg-ink px-3 pt-5 pb-5 shadow-2xl transition-[width] duration-300 ease-in-out md:flex ${collapsed ? 'md:w-[68px]' : 'md:w-[260px]'}`}
      aria-label={t('nav.sidebar')}
    >
      <div
        className={`mb-8 flex min-h-11 items-center ${collapsed ? 'justify-center' : 'justify-between gap-2'}`}
      >
        <Link
          href="/"
          className={`rounded-lg ${collapsed ? 'h-10 w-10 overflow-hidden' : 'px-3'}`}
          aria-label={t('nav.geetHome')}
          title={collapsed ? t('nav.geetHome') : undefined}
        >
          <Wordmark className={collapsed ? 'h-10 w-auto max-w-none' : 'w-[136px] h-auto'} />
        </Link>
        {!collapsed && (
          <button
            type="button"
            onClick={onToggle}
            className="grid size-11 shrink-0 place-items-center rounded-lg text-dim transition-colors hover:bg-white/[.06] hover:text-mist"
            aria-label={t('nav.collapse')}
            aria-expanded="true"
            title={t('nav.collapse')}
          >
            <Menu size={21} aria-hidden="true" />
          </button>
        )}
      </div>
      <nav className="flex min-h-0 flex-col overflow-y-auto" aria-label={t('nav.main')}>
        {groups.map((group, groupIndex) => (
          <div
            key={groupIndex}
            className={`flex flex-col gap-0.5 ${groupIndex > 0 ? 'mt-2 border-t border-white/[.08] pt-2' : ''}`}
          >
            {group.map((item) =>
              item.key === 'library' && !collapsed ? (
                <SidebarLibrary key={item.href} item={item} path={path} online={online} signedIn={signedIn} />
              ) : (
                <NavItem
                  key={item.href}
                  item={item}
                  active={isActive(path, item.href)}
                  signedIn={signedIn}
                  badge={item.key === 'friends' ? friendsBadge : 0}
                  collapsed={collapsed}
                />
              ),
            )}
          </div>
        ))}
      </nav>
      <div className="mt-auto flex flex-col gap-0.5">
        <NavItem
          item={settingsItem}
          active={isActive(path, settingsItem.href)}
          signedIn={signedIn}
          collapsed={collapsed}
        />
        {collapsed && (
          <button
            type="button"
            onClick={onToggle}
            className="grid min-h-12 place-items-center rounded-lg text-dim transition-colors hover:bg-white/[.06] hover:text-mist"
            aria-label={t('nav.expand')}
            aria-expanded="false"
            title={t('nav.expand')}
          >
            <Menu size={21} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className={`mt-2 border-t border-white/[.08] pt-3 ${collapsed ? 'flex justify-center' : 'px-3'}`}>
        {signedIn ? (
          <div
            className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3'}`}
            title={collapsed ? displayName || t('nav.yourAccount') : undefined}
          >
            <UserButton />
            {!collapsed && (
              <span className="min-w-0 truncate py-1 text-sm font-semibold leading-snug text-mist">
                {displayName || t('nav.yourAccount')}
              </span>
            )}
          </div>
        ) : (
          <SignInButton mode="modal">
            <button
              type="button"
              className={`flex min-h-11 items-center rounded-lg text-sm font-bold text-dim hover:text-mist ${collapsed ? 'justify-center px-3' : 'gap-3 px-3'}`}
              aria-label={t('common.signIn')}
              title={collapsed ? t('common.signIn') : undefined}
            >
              <Users size={20} aria-hidden="true" />
              {!collapsed && t('common.signIn')}
            </button>
          </SignInButton>
        )}
      </div>
    </aside>
  );
}
