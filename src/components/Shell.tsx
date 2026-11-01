'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { SignInButton, SignUpButton, UserButton } from '@clerk/nextjs';
import { Home, Search, Library, ListMusic, Users, Inbox, Sparkles, WifiOff, ShieldCheck, Menu, X } from 'lucide-react';
import { useApp } from '@/lib/app';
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

function Wordmark({ size = 'text-3xl' }: { size?: string }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="inline-flex items-end gap-[3px] h-[18px]" aria-hidden>
        <span className="w-[3px] h-[9px] rounded-full bg-gold" /><span className="w-[3px] h-[18px] rounded-full bg-gold" /><span className="w-[3px] h-[12px] rounded-full bg-gold" />
      </span>
      <span className={`font-display ${size} leading-none`}>Listengeet</span>
    </span>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { signedIn, me, ready } = useApp();
  const [more, setMore] = useState(false);
  const [online, setOnline] = useState(true);
  const main = useRef<HTMLElement>(null);
  const items = [...MAIN, ...(me?.role === 'admin' ? [{ href: '/admin', label: 'Admin', icon: ShieldCheck }] : [])];
  const active = (h: string) => (h === '/' ? path === '/' : path.startsWith(h));

  useEffect(() => { setMore(false); main.current?.focus({ preventScroll: true }); }, [path]);
  useEffect(() => { setOnline(navigator.onLine); const u = () => setOnline(true), d = () => setOnline(false); window.addEventListener('online', u); window.addEventListener('offline', d); return () => { window.removeEventListener('online', u); window.removeEventListener('offline', d); }; }, []);

  const isAuthPage = path.startsWith('/sign-');
  if (isAuthPage) return <main className="min-h-dvh grid place-items-center p-4">{children}</main>;

  return (
    <div className="min-h-dvh md:pl-64">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] btn btn-primary">Skip to content</a>
      {/* Sidebar (desktop) */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-64 flex-col border-r border-white/[.06] bg-ink/80 backdrop-blur-xl px-4 pt-6 pb-28">
        <Link href="/" className="px-3 mb-8 rounded-lg" aria-label="Listengeet home"><Wordmark /></Link>
        <nav className="flex flex-col" aria-label="Main">
          {GROUPS.map((g, gi) => (
            <div key={gi} className={`flex flex-col gap-0.5 ${gi > 0 ? 'mt-3 pt-3 border-t border-white/[.06]' : ''}`}>
              {items.filter((i) => g.includes(i.href)).sort((a, b) => g.indexOf(a.href) - g.indexOf(b.href)).map(({ href, label, icon: I }) => (
                <Link key={href} href={href} aria-current={active(href) ? 'page' : undefined} className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition-colors ${active(href) ? 'bg-white/[.07] text-mist font-semibold' : 'text-dim hover:text-mist hover:bg-white/[.04]'}`}>
                  {active(href) && <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-gold" aria-hidden />}
                  <I size={19} strokeWidth={active(href) ? 2.2 : 1.8} className={active(href) ? 'text-gold' : ''} />{label}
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
        <Link href="/" className="md:hidden rounded-lg" aria-label="Listengeet home"><Wordmark size="text-2xl" /></Link>
        <div className="hidden md:block" />
        <div className="flex items-center gap-2">
          {!online && <span className="text-xs font-semibold bg-warn/15 text-warn ring-1 ring-warn/30 rounded-full px-3 py-1">Offline</span>}
          {ready && !signedIn && (<><SignInButton mode="modal"><button className="btn btn-ghost">Sign in</button></SignInButton><SignUpButton mode="modal"><button className="btn btn-primary">Sign up free</button></SignUpButton></>)}
          {signedIn && <UserButton />}
          <button className="md:hidden grid place-items-center size-10 -mr-2 rounded-full text-dim hover:text-mist" aria-label="More pages" onClick={() => setMore((m) => !m)}>{more ? <X size={22} /> : <Menu size={22} />}</button>
        </div>
      </header>

      {more && (
        <div className="md:hidden fixed inset-x-0 top-14 z-30 bg-ink/95 backdrop-blur-xl border-b border-white/[.07] p-3 grid grid-cols-2 gap-2 shadow-2xl animate-drop">
          {items.map(({ href, label, icon: I }) => <Link key={href} href={href} aria-current={active(href) ? 'page' : undefined} className={`flex items-center gap-2.5 rounded-xl px-3.5 py-3 text-sm font-medium ring-1 ring-inset ${active(href) ? 'bg-gold/10 ring-gold/30 text-gold2' : 'bg-white/[.04] ring-white/[.06]'}`}><I size={18} strokeWidth={1.8} />{label}</Link>)}
        </div>
      )}

      <main id="main" ref={main} tabIndex={-1} className="px-4 md:px-10 pt-8 md:pt-10 pb-60 md:pb-40 max-w-5xl outline-none">{children}</main>

      <PlayerBar />

      {/* Bottom nav (mobile) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-ink/85 backdrop-blur-xl border-t border-white/[.07] grid grid-cols-5 items-start pt-1.5 h-[calc(58px+var(--safe-b))] pb-[var(--safe-b)]" aria-label="Primary">
        {items.filter((i) => MOBILE.includes(i.href)).map(({ href, label, icon: I }) => (
          <Link key={href} href={href} aria-current={active(href) ? 'page' : undefined} className={`flex flex-col items-center gap-0.5 text-[10.5px] font-semibold ${active(href) ? 'text-gold2' : 'text-dim'}`}>
            <span className={`grid place-items-center h-7 w-12 rounded-full transition-colors ${active(href) ? 'bg-gold/15' : ''}`}><I size={20} strokeWidth={active(href) ? 2.2 : 1.8} /></span>{label}
          </Link>
        ))}
      </nav>
      <SignInPrompt />
    </div>
  );
}
