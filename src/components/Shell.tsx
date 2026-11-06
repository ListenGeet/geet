'use client';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { SignInButton, SignUpButton, UserButton } from '@clerk/nextjs';
import { ChevronLeft, Users, WifiOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useApp } from '@/lib/app';
import { usePlayer } from '@/lib/player';
import { LEGAL_LINKS } from '@/lib/legal';
import { BOTTOM_NAV, SETTINGS_ITEM, isActive, saveSidebar, visibleGroups } from '@/lib/nav';
import { useLibraryTab } from '@/features/library/useLibraryTab';
import PlayerBar from './PlayerBar';
import SignInPrompt from './SignInPrompt';
import NavItem from './layout/NavItem';
import MoreSheet from './layout/MoreSheet';
import SidebarLibrary from './layout/SidebarLibrary';
import { useNavBadges } from './layout/useNavBadges';

function Wordmark({ className = '' }: { className?: string }) {
  return (
    <Image
      src="/brand/geet-wordmark-white.png"
      alt=""
      width={272}
      height={89}
      sizes="272px"
      priority
      className={className}
    />
  );
}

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

  // "/" jumps to search (like most music apps), unless you are typing somewhere.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (
        e.key !== '/' ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) ||
        el.isContentEditable
      )
        return;
      e.preventDefault();
      router.push('/search');
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [router]);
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
      {/* Desktop only. Phones use the bottom bar plus the More sheet. */}
      <aside
        id="geet-sidebar"
        className={`fixed inset-y-0 left-0 z-50 hidden flex-col bg-ink px-3 pt-5 pb-5 shadow-2xl transition-[width] duration-300 ease-in-out md:flex ${sidebarCollapsed ? 'md:w-[68px]' : 'md:w-[260px]'}`}
        aria-label={t('nav.sidebar')}
      >
        <div className={`mb-8 flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between'}`}>
          <Link
            href="/"
            className={`rounded-lg ${sidebarCollapsed ? 'h-10 w-10 overflow-hidden' : 'px-3'}`}
            aria-label={t('nav.geetHome')}
            title={sidebarCollapsed ? t('nav.geetHome') : undefined}
          >
            <Wordmark className={sidebarCollapsed ? 'h-10 w-auto max-w-none' : 'w-[136px] h-auto'} />
          </Link>
        </div>
        <nav className="flex min-h-0 flex-col overflow-y-auto" aria-label={t('nav.main')}>
          {groups.map((g, gi) => (
            <div
              key={gi}
              className={`flex flex-col gap-0.5 ${gi > 0 ? 'mt-2 pt-2 border-t border-white/[.08]' : ''}`}
            >
              {g.map((item) =>
                item.key === 'library' && !sidebarCollapsed ? (
                  <SidebarLibrary
                    key={item.href}
                    item={item}
                    path={path}
                    online={online}
                    signedIn={signedIn}
                  />
                ) : (
                  <NavItem
                    key={item.href}
                    item={item}
                    active={isActive(path, item.href)}
                    signedIn={signedIn}
                    badge={item.key === 'friends' ? badges.friends : 0}
                    collapsed={sidebarCollapsed}
                  />
                ),
              )}
            </div>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-0.5">
          <NavItem
            item={SETTINGS_ITEM}
            active={isActive(path, SETTINGS_ITEM.href)}
            signedIn={signedIn}
            collapsed={sidebarCollapsed}
          />
          <button
            type="button"
            onClick={toggleSidebar}
            className={`flex min-h-12 items-center rounded-lg text-[15px] font-bold text-dim transition-colors hover:text-mist ${sidebarCollapsed ? 'justify-center px-3' : 'gap-3 px-3'}`}
            aria-label={sidebarCollapsed ? t('nav.expand') : t('nav.collapse')}
            aria-expanded={!sidebarCollapsed}
            title={sidebarCollapsed ? t('nav.expand') : t('nav.collapse')}
          >
            <ChevronLeft
              size={21}
              aria-hidden="true"
              className={`transition-transform duration-300 ${sidebarCollapsed ? 'rotate-180' : ''}`}
            />
            {!sidebarCollapsed && t('nav.collapse')}
          </button>
        </div>
        <div
          className={`mt-2 border-t border-white/[.08] pt-3 ${sidebarCollapsed ? 'flex justify-center' : 'px-3'}`}
        >
          {signedIn ? (
            <div
              className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-3'}`}
              title={sidebarCollapsed ? me?.display_name || t('nav.yourAccount') : undefined}
            >
              <UserButton />
              {!sidebarCollapsed && (
                <span className="min-w-0 truncate py-1 text-sm font-semibold leading-snug text-mist">
                  {me?.display_name || t('nav.yourAccount')}
                </span>
              )}
            </div>
          ) : (
            <SignInButton mode="modal">
              <button
                type="button"
                className={`flex min-h-11 items-center rounded-lg text-sm font-bold text-dim hover:text-mist ${sidebarCollapsed ? 'justify-center px-3' : 'gap-3 px-3'}`}
                aria-label={t('common.signIn')}
                title={sidebarCollapsed ? t('common.signIn') : undefined}
              >
                <Users size={20} aria-hidden="true" />
                {!sidebarCollapsed && t('common.signIn')}
              </button>
            </SignInButton>
          )}
        </div>
      </aside>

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

      {/* Bottom nav (phones). The only primary nav on a phone; the rest is in the More sheet. */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-gradient-to-t from-black via-black/95 to-black/80 grid grid-cols-5 items-center h-[calc(64px+var(--safe-b))] pb-[var(--safe-b)]"
        aria-label={t('nav.primary')}
      >
        {BOTTOM_NAV.map((item) => (
          <NavItem
            key={item.href}
            item={item}
            active={isActive(path, item.href)}
            signedIn={signedIn}
            badge={item.key === 'friends' ? badges.friends : 0}
            mobile
          />
        ))}
      </nav>
      <SignInPrompt />
    </div>
  );
}
