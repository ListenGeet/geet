'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { SignInButton, SignUpButton, UserButton } from '@clerk/nextjs';
import { WifiOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useApp } from '@/lib/app';
import { usePlayer } from '@/lib/player';
import { LEGAL_LINKS } from '@/lib/legal';
import { BOTTOM_NAV, SETTINGS_ITEM, isActive, saveSidebar, visibleGroups } from '@/lib/nav';
import { useLibraryTab } from '@/features/library/useLibraryTab';
import PlayerBar from './PlayerBar';
import SignInPrompt from './SignInPrompt';
import MoreSheet from './layout/MoreSheet';
import { useNavBadges } from './layout/useNavBadges';
import { useGlobalShortcuts } from './layout/useGlobalShortcuts';
import ShortcutsDialog from './layout/ShortcutsDialog';
import DesktopSidebar from './layout/DesktopSidebar';
import BottomNav from './layout/BottomNav';
import Wordmark from './layout/Wordmark';

export default function Shell({
  children,
  initialCollapsed = false,
}: {
  children: React.ReactNode;
  /** From the cookie, read on the server, so the sidebar is the right width on first paint. */
  initialCollapsed?: boolean;
}) {
  const t = useTranslations();
  const path = usePathname();
  const { signedIn, me, ready, isAdmin, sb, uid } = useApp();
  const router = useRouter();
  const [online, setOnline] = useState(true);
  const [playerBarHidden, setPlayerBarHidden] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(initialCollapsed);
  const main = useRef<HTMLElement>(null);
  const player = usePlayer();
  const libraryTab = useLibraryTab();
  const badges = useNavBadges({ sb, uid, enabled: ready && signedIn && online, path });
  const groups = visibleGroups(isAdmin);
  const toggleSidebar = () => {
    const next = !sidebarCollapsed;
    setSidebarCollapsed(next);
    saveSidebar(next);
  };

  useEffect(() => {
    main.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [path]);

  useEffect(() => {
    setPlayerBarHidden(false);
  }, [player.current?.id]);

  // Browser tab shows what is playing.
  const nowTitle = player.current ? `${player.current.title} · ${player.current.artist}` : null;
  const nowPlaying = player.playing;
  useEffect(() => {
    document.title = nowTitle ? `${nowPlaying ? '▶ ' : ''}${nowTitle}` : 'Geet';
  }, [nowTitle, nowPlaying]);

  useGlobalShortcuts();
  // First sign-in: ask for language and favourite artists once (onboarded is false only for brand-new accounts).
  useEffect(() => {
    if (
      ready &&
      signedIn &&
      me &&
      me.onboarded === false &&
      !path.startsWith('/onboarding') &&
      navigator.onLine
    )
      router.replace('/onboarding');
  }, [ready, signedIn, me, path, router]);
  useEffect(() => {
    setOnline(navigator.onLine);
    const u = () => setOnline(true),
      d = () => setOnline(false);
    window.addEventListener('online', u);
    window.addEventListener('offline', d);
    return () => {
      window.removeEventListener('online', u);
      window.removeEventListener('offline', d);
    };
  }, []);
  // Opening the app with no network lands on Downloads (the only thing that works). Going offline later only shows the banner link.
  const openedOffline = useRef(false);
  useEffect(() => {
    if (openedOffline.current || !ready || !signedIn) return;
    openedOffline.current = true;
    if (!navigator.onLine && path === '/') router.replace('/library#downloads');
  }, [ready, signedIn, path, router]);

  if (path.startsWith('/sign-'))
    return <main className="min-h-dvh grid place-items-center p-4">{children}</main>;
  if (path.startsWith('/onboarding'))
    return <main className="min-h-dvh px-4 py-8 md:py-14 max-w-3xl mx-auto">{children}</main>;

  const onDownloads = isActive(path, '/library') && libraryTab === 'downloads';
  const barVisible = player.current && !playerBarHidden;

  return (
    <div
      className={`min-h-dvh transition-[padding] duration-300 ease-in-out ${sidebarCollapsed ? 'md:pl-[68px]' : 'md:pl-[260px]'}`}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] btn btn-primary"
      >
        {t('common.skipToContent')}
      </a>
      <DesktopSidebar
        collapsed={sidebarCollapsed}
        groups={groups}
        path={path}
        online={online}
        signedIn={signedIn}
        displayName={me?.display_name}
        friendsBadge={badges.friends}
        settingsItem={SETTINGS_ITEM}
        isActive={isActive}
        onToggle={toggleSidebar}
      />

      {/* Top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 px-4 md:px-8 h-14 bg-[#121212]/90 backdrop-blur-md">
        <Link href="/" className="rounded-lg md:hidden" aria-label={t('nav.geetHome')}>
          <Wordmark className="w-[112px] h-auto" />
        </Link>
        <div className="hidden md:block" />
        <div className="flex items-center justify-end gap-2">
          {ready && !signedIn && (
            <>
              <SignInButton mode="modal">
                <button className="btn btn-ghost">{t('common.signIn')}</button>
              </SignInButton>
              <span className="hidden sm:block">
                <SignUpButton mode="modal">
                  <button className="btn btn-primary">{t('common.signUpFree')}</button>
                </SignUpButton>
              </span>
            </>
          )}
          {signedIn && (
            <span className="hidden md:block">
              <UserButton />
            </span>
          )}
          <MoreSheet unread={badges.inbox} online={online} />
        </div>
      </header>

      {!online && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-warn/10 border-b border-warn/25 text-warn text-xs font-medium px-4 py-1.5"
        >
          <span className="inline-flex items-center gap-2">
            <WifiOff size={14} aria-hidden="true" />
            {t('common.offlineBanner')}
          </span>
          {signedIn && !onDownloads && (
            <Link href="/library#downloads" className="py-1.5 font-bold underline underline-offset-2">
              {t('common.openDownloads')}
            </Link>
          )}
        </div>
      )}

      <main
        id="main"
        ref={main}
        key={path}
        tabIndex={-1}
        data-player-bar-visible={barVisible ? 'true' : 'false'}
        style={
          {
            '--chat-height': barVisible ? 'calc(100dvh - 14rem)' : 'calc(100dvh - 10rem)',
            '--chat-height-md': barVisible ? 'calc(100dvh - 11rem)' : 'calc(100dvh - 7rem)',
          } as React.CSSProperties
        }
        className={`animate-fade px-4 md:px-10 pt-8 md:pt-10 ${barVisible ? 'pb-24 md:pb-40' : 'pb-5 md:pb-5'} max-w-5xl outline-none`}
      >
        {children}
        <footer className="mt-12 flex flex-wrap gap-x-5 gap-y-1 text-xs text-dim">
          {LEGAL_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="underline-offset-2 hover:text-mist hover:underline">
              {l.label}
            </Link>
          ))}
        </footer>
      </main>

      <PlayerBar
        miniHidden={playerBarHidden}
        onHide={() => {
          player.pause();
          setPlayerBarHidden(true);
        }}
      />

      <BottomNav
        items={BOTTOM_NAV}
        path={path}
        signedIn={signedIn}
        friendsBadge={badges.friends}
        isActive={isActive}
      />
      <SignInPrompt />
      <ShortcutsDialog />
    </div>
  );
}
