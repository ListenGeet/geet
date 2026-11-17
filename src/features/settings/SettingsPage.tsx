'use client';
import { useTranslations } from 'next-intl';
import { useApp } from '@/lib/app';
import { PageTitle } from '@/components/ui';
import LanguageSection from './LanguageSection';
import PlaybackSection from './PlaybackSection';
import DownloadsSection from './DownloadsSection';
import ShortcutsSection from './ShortcutsSection';
import AccountSection from './AccountSection';

/** Language for everyone; playback and downloads once signed in; account at the bottom. */
export default function SettingsPage() {
  const t = useTranslations('settings');
  const { signedIn } = useApp();
  return (
    <div className="max-w-2xl">
      <PageTitle sub={t('sub')}>{t('title')}</PageTitle>
      <div className="flex flex-col gap-4">
        <LanguageSection />
        {signedIn && <PlaybackSection />}
        {signedIn && <DownloadsSection />}
        <div className="hidden md:block">
          <ShortcutsSection />
        </div>
        <AccountSection />
      </div>
    </div>
  );
}
