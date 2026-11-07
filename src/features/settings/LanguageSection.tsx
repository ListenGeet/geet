'use client';
import { useTranslations } from 'next-intl';
import LocaleSwitch from '@/components/layout/LocaleSwitch';
import Section from './Section';

export default function LanguageSection() {
  const t = useTranslations('settings.language');
  return (
    <Section title={t('title')}>
      <LocaleSwitch className="max-w-md" />
      <p className="text-sm leading-relaxed text-dim">{t('help')}</p>
    </Section>
  );
}
