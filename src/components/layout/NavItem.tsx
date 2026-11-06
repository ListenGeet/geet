'use client';
import Link from 'next/link';
import { SignInButton } from '@clerk/nextjs';
import { useTranslations } from 'next-intl';
import type { NavDef } from '@/lib/nav';
import { NAV_ICONS } from './navIcons';

/** One destination, shown in the sidebar (rail or full) or in the phone's bottom bar. Guests get a sign-in prompt where an account is needed. */
export default function NavItem({
  item,
  active,
  signedIn,
  badge = 0,
  mobile = false,
  collapsed = false,
}: {
  item: NavDef;
  active: boolean;
  signedIn: boolean;
  badge?: number;
  mobile?: boolean;
  collapsed?: boolean;
}) {
  const t = useTranslations('nav');
  const Icon = NAV_ICONS[item.key];
  const name = t(item.key);
  // The active page gets a bar on its edge as well as brighter text, so it doesn't rely on colour alone.
  const bar = active
    ? mobile
      ? 'before:absolute before:top-0 before:left-1/2 before:h-[3px] before:w-8 before:-translate-x-1/2 before:rounded-b-full before:bg-accent'
      : 'bg-white/[.06] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-accent'
    : '';
  const className = mobile
    ? `relative flex flex-col items-center justify-center gap-0.5 min-h-12 text-[11px] font-semibold ${active ? 'text-mist' : 'text-dim'} ${bar}`
    : `relative flex items-center ${collapsed ? 'justify-center' : 'gap-3'} rounded-lg px-3 min-h-12 text-[15px] font-bold transition-colors ${active ? 'text-mist' : 'text-dim hover:text-mist'} ${bar}`;
  // The number is for eyes; screen readers get the full sentence instead.
  const badgeText = badge > 0 && (
    <>
      <span aria-hidden="true">{badge}</span>
      <span className="sr-only">{t('friendRequests', { count: badge })}</span>
    </>
  );
  const content = (
    <>
      <span className={mobile ? 'relative grid place-items-center h-7 w-12' : undefined}>
        <Icon size={24} strokeWidth={active ? 2.6 : 1.8} aria-hidden="true" />
        {mobile && item.key === 'friends' && badge > 0 && (
          <span className="absolute top-0 right-1.5 grid place-items-center min-w-4 h-4 px-1 rounded-full bg-accent text-ink text-[10px] font-bold ring-2 ring-ink">
            {badgeText}
          </span>
        )}
      </span>
      {!mobile && item.key === 'friends' && badge > 0 && (
        <span
          className={`${collapsed ? 'absolute -right-1 -top-1 min-w-4 h-4 text-[10px]' : 'ml-auto min-w-5 h-5 text-xs'} grid place-items-center px-1.5 rounded-full bg-accent text-ink font-bold`}
        >
          {badgeText}
        </span>
      )}
      {(!collapsed || mobile) && <span className="min-w-0 truncate py-1 leading-snug">{name}</span>}
    </>
  );
  const label = signedIn || item.guest ? name : t('signInToOpen', { name });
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
