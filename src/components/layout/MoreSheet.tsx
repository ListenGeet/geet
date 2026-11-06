'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import { SignInButton, SignUpButton, UserButton, useClerk } from '@clerk/nextjs';
import { Download, Inbox, LogOut, Menu, Settings, ShieldCheck, WifiOff, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useApp } from '@/lib/app';
import { LEGAL_LINKS } from '@/lib/legal';
import LocaleSwitch from './LocaleSwitch';

const item =
  'flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-[15px] font-semibold text-mist hover:bg-white/[.06]';

/** Phone only: the "More" button in the top bar and the sheet it opens (inbox, downloads, settings, language, sign out). Focus is trapped and Esc closes. */
export default function MoreSheet({ unread, online }: { unread: number; online: boolean }) {
  const t = useTranslations();
  const { signedIn, me, isAdmin } = useApp();
  const { signOut } = useClerk();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [dy, setDy] = useState(0);
  const dragFrom = useRef<number | null>(null);

  useEffect(() => setOpen(false), [path]);
  const close = () => setOpen(false);

  // Swipe the handle down to close.
  const onTouchEnd = () => {
    dragFrom.current = null;
    if (dy > 80) close();
    setDy(0);
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className="relative grid size-11 place-items-center rounded-lg text-mist hover:bg-white/[.06] md:hidden"
          aria-label={t('nav.more')}
        >
          <Menu size={23} aria-hidden="true" />
          {unread > 0 && (
            <>
              <span
                className="absolute right-2 top-2 size-2.5 rounded-full bg-accent ring-2 ring-[#121212]"
                aria-hidden="true"
              />
              <span className="sr-only">{t('nav.unreadSongs', { count: unread })}</span>
            </>
          )}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[59] bg-black/60 animate-fade md:hidden" />
        <Dialog.Content
          className="fixed inset-x-0 bottom-0 z-[60] max-h-[88dvh] overflow-y-auto rounded-t-2xl bg-plum px-4 pb-[calc(1rem+var(--safe-b))] shadow-2xl outline-none animate-sheet md:hidden"
          style={dy ? { transform: `translateY(${dy}px)`, transition: 'none' } : undefined}
        >
          <div
            className="-mx-4 grid h-7 cursor-grab touch-none place-items-center"
            onTouchStart={(e) => (dragFrom.current = e.touches[0].clientY)}
            onTouchMove={(e) =>
              dragFrom.current !== null && setDy(Math.max(0, e.touches[0].clientY - dragFrom.current))
            }
            onTouchEnd={onTouchEnd}
            aria-hidden="true"
          >
            <span className="h-1 w-10 rounded-full bg-white/25" />
          </div>
          <div className="mb-2 flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="text-lg font-extrabold">{t('more.title')}</Dialog.Title>
              <Dialog.Description className="text-sm text-dim">{t('more.description')}</Dialog.Description>
            </div>
            <Dialog.Close
              className="grid size-11 shrink-0 place-items-center rounded-lg text-dim hover:text-mist"
              aria-label={t('common.close')}
            >
              <X size={21} aria-hidden="true" />
            </Dialog.Close>
          </div>

          {signedIn ? (
            <div className="mb-2 flex items-center gap-3 border-b border-white/[.08] px-3 pb-3">
              <UserButton />
              <span className="min-w-0 truncate py-1 text-sm font-semibold leading-snug">
                {me?.display_name || t('nav.yourAccount')}
              </span>
            </div>
          ) : (
            <div className="mb-3 flex gap-2">
              <SignInButton mode="modal">
                <button type="button" className="btn btn-ghost flex-1">
                  {t('common.signIn')}
                </button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button type="button" className="btn btn-primary flex-1">
                  {t('common.signUpFree')}
                </button>
              </SignUpButton>
            </div>
          )}

          <nav aria-label={t('more.title')} className="flex flex-col gap-0.5">
            {signedIn && (
              <>
                <Link href="/inbox" className={item} onClick={close}>
                  <Inbox size={21} aria-hidden="true" />
                  <span className="min-w-0 truncate py-1 leading-snug">{t('nav.inbox')}</span>
                  {unread > 0 && (
                    <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-xs font-bold text-ink">
                      <span aria-hidden="true">{unread}</span>
                      <span className="sr-only">{t('nav.unreadSongs', { count: unread })}</span>
                    </span>
                  )}
                </Link>
                <Link href="/library#downloads" className={item} onClick={close}>
                  <Download size={21} aria-hidden="true" />
                  <span className="min-w-0 truncate py-1 leading-snug">{t('nav.downloads')}</span>
                  {!online && (
                    <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-warn/10 px-2 py-0.5 text-[11px] font-bold text-warn">
                      <WifiOff size={11} aria-hidden="true" />
                      {t('nav.offlineBadge')}
                    </span>
                  )}
                </Link>
              </>
            )}
            <Link href="/settings" className={item} onClick={close}>
              <Settings size={21} aria-hidden="true" />
              <span className="min-w-0 truncate py-1 leading-snug">{t('nav.settings')}</span>
            </Link>
            {isAdmin && (
              <Link href="/admin" className={item} onClick={close}>
                <ShieldCheck size={21} aria-hidden="true" />
                <span className="min-w-0 truncate py-1 leading-snug">{t('nav.admin')}</span>
              </Link>
            )}
          </nav>

          <div className="mt-3 border-t border-white/[.08] pt-3">
            <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-dim">
              {t('common.language')}
            </p>
            <LocaleSwitch />
          </div>

          {signedIn && (
            <button type="button" className={`${item} mt-3`} onClick={() => signOut({ redirectUrl: '/' })}>
              <LogOut size={21} aria-hidden="true" />
              {t('common.signOut')}
            </button>
          )}

          <ul
            className="mt-3 flex flex-wrap gap-x-5 gap-y-1 px-1 text-xs text-dim"
            aria-label={t('more.legal')}
          >
            {LEGAL_LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="inline-block py-2 underline-offset-2 hover:text-mist hover:underline"
                  onClick={close}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
