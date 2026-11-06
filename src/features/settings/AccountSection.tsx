'use client';
import { useState } from 'react';
import { SignInButton, useClerk, useUser } from '@clerk/nextjs';
import { useTranslations } from 'next-intl';
import { useApp, useToast } from '@/lib/app';
import { LEGAL } from '@/lib/legal';
import { useConfirm } from '@/components/ui';
import Section from './Section';

export default function AccountSection() {
  const t = useTranslations('settings.account');
  const tc = useTranslations('common');
  const { signedIn, ready } = useApp();
  const { user } = useUser();
  const clerk = useClerk();
  const toast = useToast();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);

  // Ends every other web session first, then this one, so the page never keeps a half signed-in state.
  async function signOutEverywhere() {
    if (!user || busy) return;
    const ok = await confirm({
      title: t('signOutAll'),
      body: t('signOutAllHelp'),
      confirmLabel: t('signOutAll'),
    });
    if (!ok) return;
    setBusy(true);
    try {
      const sessions = await user.getSessions();
      await Promise.all(sessions.filter((s) => s.id !== clerk.session?.id).map((s) => s.revoke()));
      await clerk.signOut({ redirectUrl: '/' });
    } catch {
      toast(t('signOutAllFailed'), 'error');
      setBusy(false);
    }
  }

  if (!ready) return null;
  if (!signedIn)
    return (
      <Section title={t('title')}>
        <p className="text-sm leading-relaxed text-dim">{t('signedOut')}</p>
        <SignInButton mode="modal">
          <button type="button" className="btn btn-primary self-start">
            {tc('signIn')}
          </button>
        </SignInButton>
      </Section>
    );
  return (
    <Section title={t('title')}>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-ghost" onClick={() => clerk.signOut({ redirectUrl: '/' })}>
          {tc('signOut')}
        </button>
        <button type="button" className="btn btn-ghost" disabled={busy} onClick={signOutEverywhere}>
          {t('signOutAll')}
        </button>
      </div>
      <div className="border-t border-white/[.08] pt-4">
        <p className="text-sm leading-relaxed text-dim">{t('deleteHelp')}</p>
        <a
          className="mt-3 inline-flex min-h-11 items-center font-bold text-warn underline underline-offset-2"
          href={`mailto:${LEGAL.email.privacy}?subject=${encodeURIComponent('Delete my Geet account')}`}
        >
          {t('delete')}
        </a>
      </div>
    </Section>
  );
}
