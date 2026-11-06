'use client';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { SignInButton, SignUpButton, UserButton } from '@clerk/nextjs';
import {
  Home,
  Search,
  Library,
  Users,
  Inbox,
  Sparkles,
  WifiOff,
  ShieldCheck,
  ChevronLeft,
  Menu,
  X,
} from 'lucide-react';
import { useApp } from '@/lib/app';
import { usePlayer } from '@/lib/player';
import { LEGAL_LINKS } from '@/lib/legal';
import PlayerBar from './PlayerBar';
import SignInPrompt from './SignInPrompt';

const MAIN = [
  { href: '/', label: 'Home', icon: Home, guest: true },
  { href: '/search', label: 'Search', icon: Search, guest: true },
  { href: '/library', label: 'Library', icon: Library },
  { href: '/friends', label: 'Friends', icon: Users },
  { href: '/inbox', label: 'Inbox', icon: Inbox },
  { href: '/assistant', label: 'Assistant', icon: Sparkles },
];
const MOBILE = ['/', '/search', '/library', '/friends', '/assistant'];
// Sidebar sections, separated by hairlines: discover, your music, people.
const GROUPS = [['/', '/search', '/assistant'], ['/library'], ['/friends', '/inbox']];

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

function NavItem({
  item,
  active,
  signedIn,
  pending,
  mobile = false,
  collapsed = false,
}: {
  item: { href: string; label: string; icon: React.ElementType; guest?: boolean };
  active: boolean;
  signedIn: boolean;
  pending: number;
  mobile?: boolean;
  collapsed?: boolean;
}) {
  const Icon = item.icon;
  const className = mobile
    ? `flex flex-col items-center justify-center gap-0.5 min-h-12 text-[11px] font-semibold ${active ? 'text-mist' : 'text-dim'}`
    : `relative flex items-center ${collapsed ? 'justify-center' : 'gap-3'} rounded-lg px-3 min-h-12 text-[15px] font-bold transition-colors ${active ? 'text-mist' : 'text-dim hover:text-mist'}`;
  const content = (
    <>
      <span className={mobile ? 'relative grid place-items-center h-7 w-12' : undefined}>
        <Icon size={24} strokeWidth={active ? 2.6 : 1.8} />
        {mobile && item.href === '/friends' && pending > 0 && (
          <span
            className="absolute top-0 right-1.5 grid place-items-center min-w-4 h-4 px-1 rounded-full bg-accent text-ink text-[10px] font-bold ring-2 ring-ink"
            aria-label={`${pending} friend requests`}
          >
            {pending}
          </span>
        )}
      </span>
      {!mobile && item.href === '/friends' && pending > 0 && (
        <span
          className={`${collapsed ? 'absolute -right-1 -top-1 min-w-4 h-4 text-[10px]' : 'ml-auto min-w-5 h-5 text-xs'} grid place-items-center px-1.5 rounded-full bg-accent text-ink font-bold`}
          aria-label={`${pending} friend requests`}
        >
          {pending}
        </span>
      )}
      {(!collapsed || mobile) && item.label}
    </>
  );
  const label = signedIn || item.guest ? item.label : `Sign in to open ${item.label}`;
  if (signedIn || item.guest)
    return (
      <Link
        href={item.href}
        aria-current={active ? 'page' : undefined}
        aria-label={collapsed ? label : undefined}
        title={collapsed ? label : undefined}
        className={className}
      >
        {content}
      </Link>
    );
  return (
    <SignInButton mode="modal">
      <button type="button" className={className} aria-label={label} title={collapsed ? label : undefined}>
        {content}
      </button>
    </SignInButton>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { signedIn, me, ready, isAdmin } = useApp();
  const router = useRouter();
  const [online, setOnline] = useState(true);
  const [playerBarHidden, setPlayerBarHidden] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const main = useRef<HTMLElement>(null);
  const player = usePlayer();
  const { sb, uid } = useApp();
  const [pending, setPending] = useState(0);
  const items = [...MAIN, ...(isAdmin ? [{ href: '/admin', label: 'Admin', icon: ShieldCheck }] : [])];
  const mobileItems = MAIN.filter((item) => MOBILE.includes(item.href));
  const active = (h: string) => (h === '/' ? path === '/' : path.startsWith(h));

  useEffect(() => {
    try {
      setSidebarCollapsed(localStorage.getItem('geet-sidebar-collapsed') === 'true');
    } catch {}
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem('geet-sidebar-collapsed', String(sidebarCollapsed));
    } catch {}
  }, [sidebarCollapsed]);
  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [path]);

  useEffect(() => {
    main.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [path]);

  useEffect(() => {
    setPlayerBarHidden(false);
  }, [player.current?.id]);

  // Pending friend requests -> badge on Friends. One count at start, then live updates; re-checked when the tab comes back to the front.
  useEffect(() => {
    if (!ready || !signedIn || !uid || !online) {
      setPending(0);
      return;
    }
    let off = false;
    const load = () =>
      sb
        .from('friendships')
        .select('id', { count: 'exact', head: true })
        .eq('addressee', uid)
        .eq('status', 'pending')
        .then(({ count }) => {
          if (!off) setPending(count ?? 0);
        });
    load();
    const ch = sb
      .channel(`shell-friend-badge:${uid}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friendships' }, load)
      .subscribe();
    const visible = () => {
      if (!document.hidden) load();
    };
    document.addEventListener('visibilitychange', visible);
    return () => {
      off = true;
      document.removeEventListener('visibilitychange', visible);
      sb.removeChannel(ch);
    };
  }, [sb, uid, ready, signedIn, online]);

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

  if (path.startsWith('/sign-'))
    return <main className="min-h-dvh grid place-items-center p-4">{children}</main>;
  if (path.startsWith('/onboarding'))
    return <main className="min-h-dvh px-4 py-8 md:py-14 max-w-3xl mx-auto">{children}</main>;

  return (
    <div
      className={`min-h-dvh transition-[padding] duration-300 ease-in-out ${sidebarCollapsed ? 'md:pl-[68px]' : 'md:pl-[260px]'}`}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] btn btn-primary"
      >
        Skip to content
      </a>
      <div
        className={`fixed inset-0 z-40 bg-black/55 transition-opacity duration-300 md:hidden ${mobileSidebarOpen ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        aria-hidden="true"
        onClick={() => setMobileSidebarOpen(false)}
      />
      {/* Desktop collapses to a mini rail; mobile uses the same sidebar as an off-canvas drawer. */}
      <aside
        id="geet-sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-ink px-3 pt-5 pb-5 shadow-2xl transition-[width,transform] duration-300 ease-in-out ${sidebarCollapsed ? 'md:w-[68px]' : 'md:w-[260px]'} w-[260px] ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}
        aria-label="Sidebar"
      >
        <div className={`mb-8 flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between'}`}>
          <Link
            href="/"
            className={`rounded-lg ${sidebarCollapsed ? 'h-10 w-10 overflow-hidden' : 'px-3'}`}
            aria-label="Geet home"
            title={sidebarCollapsed ? 'Geet home' : undefined}
          >
            <Wordmark className={sidebarCollapsed ? 'h-10 w-auto max-w-none' : 'w-[136px] h-auto'} />
          </Link>
          <button
            type="button"
            className="grid size-11 place-items-center rounded-lg text-dim hover:text-mist md:hidden"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={21} />
          </button>
        </div>
        <nav className="flex flex-col" aria-label="Main">
          {GROUPS.map((g, gi) => (
            <div
              key={gi}
              className={`flex flex-col gap-0.5 ${gi > 0 ? 'mt-2 pt-2 border-t border-white/[.08]' : ''}`}
            >
              {items
                .filter((i) => g.includes(i.href))
                .sort((a, b) => g.indexOf(a.href) - g.indexOf(b.href))
                .map((item) => (
                  <NavItem
                    key={item.href}
                    item={item}
                    active={active(item.href)}
                    signedIn={signedIn}
                    pending={pending}
                    collapsed={sidebarCollapsed}
                  />
                ))}
            </div>
          ))}
          {items.some((i) => i.href === '/admin') && (
            <div className="mt-2 pt-2 border-t border-white/[.08]">
              <Link
                href="/admin"
                aria-current={active('/admin') ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 min-h-12 text-[15px] font-bold ${active('/admin') ? 'text-mist' : 'text-dim hover:text-mist'}`}
              >
                <ShieldCheck size={19} strokeWidth={1.8} />
                Admin
              </Link>
            </div>
          )}
        </nav>
        <button
          type="button"
          onClick={() => setSidebarCollapsed((value) => !value)}
          className={`mt-auto hidden min-h-12 items-center rounded-lg text-[15px] font-bold text-dim transition-colors hover:text-mist md:flex ${sidebarCollapsed ? 'justify-center px-3' : 'gap-3 px-3'}`}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!sidebarCollapsed}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <ChevronLeft
            size={21}
            className={`transition-transform duration-300 ${sidebarCollapsed ? 'rotate-180' : ''}`}
          />
          {!sidebarCollapsed && 'Collapse sidebar'}
        </button>
        <div
          className={`mt-2 border-t border-white/[.08] pt-3 ${sidebarCollapsed ? 'flex justify-center' : 'px-3'}`}
        >
          {signedIn ? (
            <div
              className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-3'}`}
              title={sidebarCollapsed ? me?.display_name || 'Account' : undefined}
            >
              <UserButton />
              <span className="min-w-0 truncate text-sm font-semibold text-mist">
                {!sidebarCollapsed && (me?.display_name || 'Your account')}
              </span>
            </div>
          ) : (
            <SignInButton mode="modal">
              <button
                type="button"
                className={`flex min-h-11 items-center rounded-lg text-sm font-bold text-dim hover:text-mist ${sidebarCollapsed ? 'justify-center px-3' : 'gap-3 px-3'}`}
                aria-label="Sign in"
                title={sidebarCollapsed ? 'Sign in' : undefined}
              >
                <Users size={20} />
                {!sidebarCollapsed && 'Sign in'}
              </button>
            </SignInButton>
          )}
        </div>
      </aside>

      {/* Top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 px-4 md:px-8 h-14 bg-[#121212]/90 backdrop-blur-md">
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            className="grid size-11 place-items-center rounded-lg text-mist hover:bg-white/[.06]"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Open navigation"
            aria-expanded={mobileSidebarOpen}
            aria-controls="geet-sidebar"
          >
            <Menu size={23} />
          </button>
          <Link href="/" className="rounded-lg" aria-label="Geet home">
            <Wordmark className="w-[112px] h-auto" />
          </Link>
        </div>
        <div className="hidden md:block" />
        <div className="flex items-center justify-end gap-2 min-w-[76px]">
          {ready && !signedIn && (
            <>
              <SignInButton mode="modal">
                <button className="btn btn-ghost">Sign in</button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button className="btn btn-primary">Sign up free</button>
              </SignUpButton>
            </>
          )}
          {signedIn && (
            <Link
              href="/inbox"
              aria-label="Inbox"
              className="md:hidden grid place-items-center size-12 rounded-full text-dim hover:text-mist"
            >
              <Inbox size={21} strokeWidth={1.8} />
            </Link>
          )}
          {signedIn && <UserButton />}
        </div>
      </header>

      {!online && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 bg-warn/10 border-b border-warn/25 text-warn text-xs font-medium px-4 py-1.5"
        >
          <WifiOff size={14} />
          You’re offline. Saved songs, favourites and history still work.
        </div>
      )}

      <main
        id="main"
        ref={main}
        key={path}
        tabIndex={-1}
        data-player-bar-visible={player.current && !playerBarHidden ? 'true' : 'false'}
        style={
          {
            '--chat-height':
              player.current && !playerBarHidden ? 'calc(100dvh - 14rem)' : 'calc(100dvh - 10rem)',
            '--chat-height-md':
              player.current && !playerBarHidden ? 'calc(100dvh - 11rem)' : 'calc(100dvh - 7rem)',
          } as React.CSSProperties
        }
        className={`animate-fade px-4 md:px-10 pt-8 md:pt-10 ${player.current && !playerBarHidden ? 'pb-24 md:pb-40' : 'pb-5 md:pb-5'} max-w-5xl outline-none`}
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

      {/* Bottom nav (mobile) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-gradient-to-t from-black via-black/95 to-black/80 grid grid-cols-5 items-center h-[calc(64px+var(--safe-b))] pb-[var(--safe-b)]"
        aria-label="Primary"
      >
        {mobileItems.map((item) => (
          <NavItem
            key={item.href}
            item={item}
            active={active(item.href)}
            signedIn={signedIn}
            pending={pending}
            mobile
          />
        ))}
      </nav>
      <SignInPrompt />
    </div>
  );
}
