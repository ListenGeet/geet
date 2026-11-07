'use client';
import { useTranslations } from 'next-intl';
import { openShortcuts } from '@/lib/shortcuts';
import Section from './Section';

export default function ShortcutsSection() {
  const t = useTranslations('settings.shortcuts');
  return (
    <Section title={t('title')}>
      <button type="button" className="btn btn-ghost self-start" onClick={openShortcuts}>
        {t('title')}
      </button>
    </Section>
  );
}
