'use client';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { SignInButton, SignUpButton, UserButton } from '@clerk/nextjs';
import { Home, Search, Library, ListMusic, Users, Inbox, Sparkles, WifiOff, ShieldCheck } from 'lucide-react';
import { useApp } from '@/lib/app';
import { usePlayer } from '@/lib/player';
import PlayerBar from './PlayerBar';
import SignInPrompt from './SignInPrompt';

const MAIN = [
  { href: '/', label: 'Home', icon: Home, guest: true }, { href: '/search', label: 'Search', icon: Search, guest: true },
  { href: '/library', label: 'Library', icon: Library }, { href: '/playlists', label: 'Playlists', icon: ListMusic },
  { href: '/friends', label: 'Friends', icon: Users }, { href: '/inbox', label: 'Inbox', icon: Inbox },
  { href: '/assistant', label: 'Assistant', icon: Sparkles }, { href: '/offline', label: 'Offline', icon: WifiOff },
];
const MOBILE = ['/', '/search', '/library', '/friends', '/assistant'];
// Sidebar sections, separated by hairlines: discover, your music, people.
const GROUPS = [['/', '/search', '/assistant'], ['/library', '/playlists', '/offline'], ['/friends', '/inbox']];

function Wordmark({ className = '' }: { className?: string }) {
  return <Image src="/brand/geet-wordmark-white.png" alt="" width={272} height={89} sizes="272px" priority className={className} />;
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { signedIn, me, ready, isAdmin } = useApp();
  const router = useRouter();
  const [online, setOnline] = useState(true);
  const main = useRef<HTMLElement>(null);
  const player = usePlayer();
  const { sb, uid } = useApp();
  const [pending, setPending] = useState(0);
  const items = [...MAIN.filter((item) => signedIn || item.guest), ...(isAdmin ? [{ href: '/admin', label: 'Admin', icon: ShieldCheck }] : [])];
  const mobileItems = MAIN.filter((item) => MOBILE.includes(item.href));
  const active = (h: string) => (h === '/' ? path === '/' : path.startsWith(h));

  useEffect(() => { main.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); }, [path]);

  // Pending friend requests -> badge on Friends. One count at start, then live updates; re-checked when the tab comes back to the front.
  useEffect(() => {
    if (!ready || !signedIn || !uid || !online) { setPending(0); return; }
    let off = false;
    const load = () => sb.from('friendships').select('id', { count: 'exact', head: true }).eq('addressee', uid).eq('status', 'pending').then(({ count }) => { if (!off) setPending(count ?? 0); });
    load();
    const ch = sb.channel(`shell-friend-badge:${uid}`).on('postgres_changes', { event: '*', schema: 'public', table: 'friendships' }, load).subscribe();
    const visible = () => { if (!document.hidden) load(); };
    document.addEventListener('visibilitychange', visible);
    return () => { off = true; document.removeEventListener('visibilitychange', visible); sb.removeChannel(ch); };
  }, [sb, uid, ready, signedIn, online]);

  // Browser tab shows what is playing.
  useEffect(() => {
    const t = player.current;
    document.title = t ? `${player.playing ? '▶ ' : ''}${t.title} · ${t.artist}` : 'Geet';
  }, [player.current?.id, player.playing]); // eslint-disable-line react-hooks/exhaustive-deps

  // "/" jumps to search (like most music apps), unless you are typing somewhere.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable) return;
      e.preventDefault(); router.push('/search');
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [router]);
  // First sign-in: ask for language and favourite artists once (onboarded is false only for brand-new accounts).
  useEffect(() => { if (ready && signedIn && me && me.onboarded === false && !path.startsWith('/onboarding') && navigator.onLine) router.replace('/onboarding'); }, [ready, signedIn, me, path, router]);
  useEffect(() => { setOnline(navigator.onLine); const u = () => setOnline(true), d = () => setOnline(false); window.addEventListener('online', u); window.addEventListener('offline', d); return () => { window.removeEventListener('online', u); window.removeEventListener('offline', d); }; }, []);

  if (path.startsWith('/sign-')) return <main className="min-h-dvh grid place-items-center p-4">{children}</main>;
  if (path.startsWith('/onboarding')) return <main className="min-h-dvh px-4 py-8 md:py-14 max-w-3xl mx-auto">{children}</main>;

  return (
    <div className="min-h-dvh md:pl-64">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] btn btn-primary">Skip to content</a>
      {/* Sidebar (desktop) */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-64 flex-col border-r border-white/[.06] bg-ink/80 backdrop-blur-xl px-4 pt-6 pb-28">
        <Link href="/" className="px-3 mb-8 rounded-lg" aria-label="Geet home"><Wordmark className="w-[136px] h-auto" /></Link>
        <nav className="flex flex-col" aria-label="Main">
          {GROUPS.map((g, gi) => (
            <div key={gi} className={`flex flex-col gap-0.5 ${gi > 0 ? 'mt-3 pt-3 border-t border-white/[.06]' : ''}`}>
              {items.filter((i) => g.includes(i.href)).sort((a, b) => g.indexOf(a.href) - g.indexOf(b.href)).map(({ href, label, icon: I }) => (
                <Link key={href} href={href} aria-current={active(href) ? 'page' : undefined} className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition-colors ${active(href) ? 'bg-white/[.07] text-mist font-semibold' : 'text-dim hover:text-mist hover:bg-white/[.04]'}`}>
                  {active(href) && <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-gold" aria-hidden />}
                  <I size={19} strokeWidth={active(href) ? 2.2 : 1.8} className={active(href) ? 'text-gold' : ''} />{label}
                  {href === '/friends' && pending > 0 && <span className="ml-auto grid place-items-center min-w-5 h-5 px-1.5 rounded-full bg-gold text-ink text-xs font-bold" aria-label={`${pending} friend requests`}>{pending}</span>}
                </Link>
              ))}
            </div>
          ))}
          {items.some((i) => i.href === '/admin') && (
            <div className="mt-3 pt-3 border-t border-white/[.06]">
              <Link href="/admin" aria-current={active('/admin') ? 'page' : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] ${active('/admin') ? 'bg-white/[.07] text-mist font-semibold' : 'text-dim hover:text-mist hover:bg-white/[.04]'}`}><ShieldCheck size={19} strokeWidth={1.8} />Admin</Link>
            </div>
          )}
        </nav>
      </aside>

      {/* Top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 px-4 md:px-8 h-14 bg-ink/70 backdrop-blur-xl border-b border-white/[.05]">
        <Link href="/" className="md:hidden rounded-lg" aria-label="Geet home"><Wordmark className="w-[112px] h-auto" /></Link>
        <div className="hidden md:block" />
        <div className="flex items-center justify-end gap-2 min-w-[76px]">
          
          {ready && !signedIn && (<><SignInButton mode="modal"><button className="btn btn-ghost">Sign in</button></SignInButton><SignUpButton mode="modal"><button className="btn btn-primary">Sign up free</button></SignUpButton></>)}
          {signedIn && <Link href="/inbox" aria-label="Inbox" className="md:hidden grid place-items-center size-10 rounded-full text-dim hover:text-mist"><Inbox size={21} strokeWidth={1.8} /></Link>}
          {signedIn && <UserButton />}
        </div>
      </header>

      {!online && <div role="status" className="flex items-center justify-center gap-2 bg-warn/10 border-b border-warn/25 text-warn text-xs font-medium px-4 py-1.5"><WifiOff size={14} />You’re offline. Saved songs, favourites and history still work.</div>}

      <main id="main" ref={main} key={path} tabIndex={-1} className={`animate-fade px-4 md:px-10 pt-8 md:pt-10 ${player.current ? 'pb-24' : 'pb-5'} md:pb-40 max-w-5xl outline-none`}>{children}</main>

      <PlayerBar />

      {/* Bottom nav (mobile) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-ink/85 backdrop-blur-xl border-t border-white/[.07] grid grid-cols-5 items-start pt-1.5 h-[calc(58px+var(--safe-b))] pb-[var(--safe-b)]" aria-label="Primary">
        {mobileItems.map(({ href, label, icon: I }) => (
          <Link key={href} href={href} aria-current={active(href) ? 'page' : undefined} className={`flex flex-col items-center gap-0.5 text-[10.5px] font-semibold ${active(href) ? 'text-gold2' : 'text-dim'}`}>
            <span className={`relative grid place-items-center h-7 w-12 rounded-full transition-colors ${active(href) ? 'bg-gold/15' : ''}`}><I size={20} strokeWidth={active(href) ? 2.2 : 1.8} />{href === '/friends' && pending > 0 && <span className="absolute top-0 right-1.5 grid place-items-center min-w-4 h-4 px-1 rounded-full bg-gold text-ink text-[10px] font-bold ring-2 ring-ink" aria-label={`${pending} friend requests`}>{pending}</span>}</span>{label}
          </Link>
        ))}
      </nav>
      <SignInPrompt />
    </div>
  );
}
