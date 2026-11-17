'use client';
import { useTranslations } from 'next-intl';
import { usePlayer } from '@/lib/player';
import Section from './Section';
import Switch from './Switch';

export default function PlaybackSection() {
  const t = useTranslations('settings.playback');
  const { autoplay, setAutoplay } = usePlayer();
  return (
    <Section title={t('title')}>
      <Switch label={t('autoplay')} help={t('autoplayHelp')} checked={autoplay} onChange={setAutoplay} />
    </Section>
  );
}
