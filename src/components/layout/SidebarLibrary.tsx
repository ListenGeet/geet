'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ChevronDown, Download, Heart, History, ListMusic, WifiOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePlaylists } from '@/features/library/usePlaylists';
import { setLibraryTab, useLibraryTab, type LibraryTab } from '@/features/library/useLibraryTab';
import { isActive, type NavDef } from '@/lib/nav';
import NavItem from './NavItem';

const SECTIONS = [
  { tab: 'playlists', icon: ListMusic },
  { tab: 'favourites', icon: Heart },
  { tab: 'downloads', icon: Download },
  { tab: 'history', icon: History },
] as const;

const row = (on: boolean) =>
  `relative flex min-h-10 items-center gap-3 rounded-lg pl-10 pr-3 text-sm font-semibold transition-colors ${on ? 'bg-white/[.06] text-mist before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-accent' : 'text-dim hover:text-mist'}`;

/** The Library item with its sections underneath: Playlists (your latest 8), Favourites, Downloads, History. Full-width sidebar only. */
export default function SidebarLibrary({
  item,
  path,
  online,
  signedIn,
}: {
  item: NavDef;
  path: string;
  online: boolean;
  signedIn: boolean;
}) {
  const t = useTranslations('nav');
  const [open, setOpen] = useState(true);
  const tab = useLibraryTab();
  const playlists = usePlaylists().data ?? [];
  const onLibrary = isActive(path, '/library');

  return (
    <div>
      <div className="relative">
        <NavItem item={item} active={onLibrary && !open} signedIn={signedIn} />
        {signedIn && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="sidebar-library"
            aria-label={open ? t('hideLibrary') : t('showLibrary')}
            className="absolute right-1 top-1.5 grid size-9 place-items-center rounded-lg text-dim hover:text-mist"
          >
            <ChevronDown size={18} className={`transition-transform ${open ? '' : '-rotate-90'}`} />
          </button>
        )}
      </div>
      {open && signedIn && (
        <ul id="sidebar-library" className="flex flex-col gap-0.5">
          {SECTIONS.map(({ tab: id, icon: Icon }) => {
            const on = onLibrary && tab === id;
            return (
              <li key={id}>
                <Link
                  href={`/library#${id}`}
                  aria-current={on ? 'page' : undefined}
                  className={row(on)}
                  // Already on Library: switch the tab in place instead of navigating.
                  onClick={(e) => {
                    if (onLibrary) {
                      e.preventDefault();
                      setLibraryTab(id as LibraryTab);
                    }
                  }}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span className="min-w-0 truncate py-1 leading-snug">{t(id)}</span>
                  {id === 'downloads' && !online && (
                    <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-warn/10 px-2 py-0.5 text-[11px] font-bold text-warn">
                      <WifiOff size={11} aria-hidden="true" />
                      {t('offlineBadge')}
                    </span>
                  )}
                </Link>
                {id === 'playlists' && (
                  <ul className="mb-1 mt-0.5 flex flex-col gap-0.5">
                    {playlists.slice(0, 8).map((p) => {
                      const here = isActive(path, `/playlists/${p.id}`);
                      return (
                        <li key={p.id}>
                          <Link
                            href={`/playlists/${p.id}`}
                            aria-current={here ? 'page' : undefined}
                            className={`block min-h-9 truncate rounded-lg py-1.5 pl-14 pr-3 text-[13px] leading-snug transition-colors ${here ? 'text-mist' : 'text-dim hover:text-mist'}`}
                          >
                            {p.name}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
