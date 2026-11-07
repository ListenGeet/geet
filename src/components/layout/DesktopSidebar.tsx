'use client';

import Link from 'next/link';
import { useState } from 'react';
import { SignInButton, UserButton } from '@clerk/nextjs';
import { Menu, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { SIDEBAR_MAX_WIDTH, SIDEBAR_MIN_WIDTH } from '@/lib/nav';
import type { NavDef } from '@/lib/nav';
import NavItem from './NavItem';
import SidebarLibrary from './SidebarLibrary';
import Wordmark from './Wordmark';

export default function DesktopSidebar({
  collapsed,
  width,
  groups,
  path,
  online,
  signedIn,
  displayName,
  friendsBadge,
  settingsItem,
  isActive,
  onToggle,
  onResize,
  onResizeEnd,
}: {
  collapsed: boolean;
  width: number;
  groups: NavDef[][];
  path: string;
  online: boolean;
  signedIn: boolean;
  displayName?: string | null;
  friendsBadge: number;
  settingsItem: NavDef;
  isActive: (path: string, href: string) => boolean;
  onToggle: () => void;
  onResize: (width: number) => void;
  onResizeEnd: (width: number) => void;
}) {
  const t = useTranslations();
  const [resizing, setResizing] = useState(false);

  const resizeByKeyboard = (delta: number) => {
    const next = Math.max(SIDEBAR_MIN_WIDTH, Math.min(SIDEBAR_MAX_WIDTH, width + delta));
    onResize(next);
    onResizeEnd(next);
  };

  return (
    <aside
      id="geet-sidebar"
      className={`fixed inset-y-0 left-0 z-50 hidden flex-col bg-ink px-3 pt-5 pb-5 md:flex ${resizing ? '' : 'transition-[width] duration-200 ease-in-out'}`}
      style={{ width: collapsed ? 68 : width }}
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
      {!collapsed && (
        <div
          role="separator"
          tabIndex={0}
          aria-label={t('nav.resizeSidebar')}
          aria-orientation="vertical"
          aria-valuemin={SIDEBAR_MIN_WIDTH}
          aria-valuemax={SIDEBAR_MAX_WIDTH}
          aria-valuenow={width}
          aria-valuetext={`${width}px`}
          className="group absolute inset-y-0 right-0 z-[60] flex w-2 translate-x-1/2 cursor-col-resize touch-none justify-center outline-none focus-visible:ring-2 focus-visible:ring-accent"
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.preventDefault();
            setResizing(true);
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (event.buttons === 1) onResize(event.clientX);
          }}
          onPointerUp={(event) => {
            onResizeEnd(event.clientX);
            setResizing(false);
            event.currentTarget.releasePointerCapture(event.pointerId);
          }}
          onPointerCancel={() => {
            onResizeEnd(width);
            setResizing(false);
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft') {
              event.preventDefault();
              resizeByKeyboard(-16);
            } else if (event.key === 'ArrowRight') {
              event.preventDefault();
              resizeByKeyboard(16);
            } else if (event.key === 'Home') {
              event.preventDefault();
              resizeByKeyboard(SIDEBAR_MIN_WIDTH - width);
            } else if (event.key === 'End') {
              event.preventDefault();
              resizeByKeyboard(SIDEBAR_MAX_WIDTH - width);
            }
          }}
        >
          <span className="w-px bg-transparent transition-colors group-hover:bg-white/25 group-focus-visible:bg-accent" />
        </div>
      )}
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
